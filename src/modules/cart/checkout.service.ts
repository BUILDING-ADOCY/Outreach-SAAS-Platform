import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CheckoutStatus } from '../../common/enums/checkout-status.enum';
import { CartStatus } from '../../common/enums/cart-status.enum';
import { AuditService } from '../audit/audit.service';
import { CartService } from './cart.service';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';
import { Cart } from './entities/cart.entity';
import { CheckoutSession } from './entities/checkout-session.entity';
import { OrderService } from '../order/order.service';

@Injectable()
export class CheckoutService {
  constructor(
    @InjectRepository(CheckoutSession)
    private readonly checkoutRepository: Repository<CheckoutSession>,
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly auditService: AuditService,
  ) {}

  async createCheckoutSession(
    bakeryId: string,
    dto: CreateCheckoutSessionDto,
    options?: { publicCheckout?: boolean; correlationId?: string },
  ): Promise<CheckoutSession> {
    const cart = await this.cartService.getCartById(bakeryId, dto.cartId);

    if (cart.status !== CartStatus.ACTIVE) {
      throw new BadRequestException('Cart is not active');
    }

    if (!cart.items || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    await this.cartRepository.update(cart.id, {
      deliveryFee: dto.deliveryFee ?? 0,
      discountAmount: dto.discountAmount ?? 0,
    });
    const refreshedCart = await this.cartService.refreshCartTotals(
      bakeryId,
      cart.id,
    );

    const customerSnapshot: Record<string, unknown> | null = dto.customer
      ? { ...dto.customer }
      : null;

    const sessionEntity = this.checkoutRepository.create({
      bakeryId,
      cartId: refreshedCart.id,
      status: CheckoutStatus.PENDING,
      currency: refreshedCart.currency,
      subtotal: refreshedCart.subtotal,
      taxAmount: refreshedCart.taxAmount,
      deliveryFee: refreshedCart.deliveryFee,
      discountAmount: refreshedCart.discountAmount,
      totalAmount: refreshedCart.totalAmount,
      customerSnapshot,
      deliveryType: dto.deliveryType,
      notes: dto.notes?.trim() ?? null,
      expiresAt: new Date(Date.now() + 1000 * 60 * 30),
    });

    const session = await this.checkoutRepository.save(sessionEntity);

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: null,
      action: 'checkout.session.created',
      entityType: 'checkout_session',
      entityId: session.id,
      correlationId: options?.correlationId ?? null,
      afterSnapshot: {
        cartId: session.cartId,
        totalAmount: session.totalAmount,
      },
    });

    return session;
  }

  async confirmCheckoutSession(
    bakeryId: string,
    sessionId: string,
    correlationId?: string,
  ) {
    const session = await this.checkoutRepository.findOne({
      where: {
        id: sessionId,
        bakeryId,
      },
    });

    if (!session) {
      throw new NotFoundException('Checkout session not found');
    }

    if (session.status !== CheckoutStatus.PENDING) {
      throw new BadRequestException('Checkout session is not pending');
    }

    if (session.expiresAt.getTime() < Date.now()) {
      session.status = CheckoutStatus.EXPIRED;
      await this.checkoutRepository.save(session);
      throw new BadRequestException('Checkout session has expired');
    }

    const cart = await this.cartService.getCartById(bakeryId, session.cartId);
    if (cart.status !== CartStatus.ACTIVE) {
      throw new BadRequestException('Cart is not active');
    }

    const order = await this.orderService.createOrderWithCustomer(
      bakeryId,
      {
        customer: session.customerSnapshot ?? undefined,
        items: cart.items.map((item) => ({
          productId: item.productId,
          productVariantId: item.productVariantId ?? undefined,
          quantity: item.quantity,
        })),
        notes: session.notes ?? undefined,
        deliveryType: session.deliveryType as never,
        deliveryFee: Number(session.deliveryFee),
        discountAmount: Number(session.discountAmount),
        locationId: cart.locationId,
      },
      {
        publicOrder: true,
        correlationId,
      },
    );

    session.status = CheckoutStatus.COMPLETED;
    session.orderId = order.id;
    await this.checkoutRepository.update(session.id, {
      status: session.status,
      orderId: session.orderId,
    });

    await this.cartRepository.update(cart.id, {
      status: CartStatus.CONVERTED,
    });

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: null,
      action: 'checkout.session.confirmed',
      entityType: 'checkout_session',
      entityId: session.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        orderId: order.id,
        cartId: cart.id,
      },
    });

    return order;
  }
}
