import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Customer } from '../customer/entities/customer.entity';
import { ProductVariant } from '../menu/entities/product-variant.entity';
import { Product } from '../menu/entities/product.entity';
import { NotificationService } from '../notification/notification.service';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListOrdersDto } from './dto/list-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderItem } from './entities/order-item.entity';
import { Order } from './entities/order.entity';

interface PreparedOrderItem {
  productId: string;
  productVariantId: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

@Injectable()
export class OrderService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    private readonly notificationService: NotificationService,
  ) {}

  async createOrder(bakeryId: string, dto: CreateOrderDto): Promise<Order> {
    const orderId = await this.dataSource.transaction(async (manager) => {
      const settingsRepository = manager.getRepository(BakerySettings);
      const customerRepository = manager.getRepository(Customer);
      const productRepository = manager.getRepository(Product);
      const variantRepository = manager.getRepository(ProductVariant);
      const orderRepository = manager.getRepository(Order);
      const orderItemRepository = manager.getRepository(OrderItem);

      const settings = await settingsRepository.findOne({
        where: {
          bakeryId,
        },
      });

      if (!settings) {
        throw new NotFoundException('Bakery settings not found');
      }

      let customer: Customer | null = null;

      if (dto.customerId) {
        customer = await customerRepository.findOne({
          where: {
            id: dto.customerId,
            bakeryId,
          },
        });

        if (!customer) {
          throw new NotFoundException('Customer not found');
        }
      }

      let subtotal = 0;
      const deliveryFee = this.roundAmount(dto.deliveryFee ?? 0);
      const discountAmount = this.roundAmount(dto.discountAmount ?? 0);

      const preparedItems: PreparedOrderItem[] = [];

      for (const item of dto.items) {
        const product = await productRepository.findOne({
          where: {
            id: item.productId,
            bakeryId,
          },
        });

        if (!product || !product.isAvailable) {
          throw new BadRequestException(
            `Product ${item.productId} is not available for ordering`,
          );
        }

        let variant: ProductVariant | null = null;

        if (item.productVariantId) {
          variant = await variantRepository.findOne({
            where: {
              id: item.productVariantId,
              productId: product.id,
            },
          });

          if (!variant) {
            throw new BadRequestException(
              `Variant ${item.productVariantId} is invalid for product ${product.id}`,
            );
          }

          if (variant.stockQuantity < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock for variant ${variant.name}`,
            );
          }

          variant.stockQuantity -= item.quantity;
          await variantRepository.save(variant);
        }

        const unitPrice = this.roundAmount(
          variant ? Number(variant.price) : Number(product.price),
        );
        const lineTotal = this.roundAmount(unitPrice * item.quantity);
        subtotal += lineTotal;

        preparedItems.push({
          productId: product.id,
          productVariantId: variant?.id ?? null,
          productNameSnapshot: product.name,
          variantNameSnapshot: variant?.name ?? null,
          unitPrice,
          quantity: item.quantity,
          lineTotal,
        });
      }

      subtotal = this.roundAmount(subtotal);
      const taxRate = Number(settings.taxRate);
      const taxAmount = this.roundAmount((subtotal * taxRate) / 100);
      const totalAmount = this.roundAmount(
        subtotal + taxAmount + deliveryFee - discountAmount,
      );

      if (totalAmount < 0) {
        throw new BadRequestException('Order total cannot be negative');
      }

      const order = await orderRepository.save(
        orderRepository.create({
          bakeryId,
          customerId: customer?.id ?? null,
          orderNumber: this.generateOrderNumber(settings.orderPrefix),
          status: OrderStatus.PENDING,
          subtotal,
          taxAmount,
          deliveryFee,
          discountAmount,
          totalAmount,
          notes: dto.notes?.trim() ?? null,
          deliveryType: dto.deliveryType,
          paymentStatus: PaymentStatus.PENDING,
        }),
      );

      await orderItemRepository.save(
        preparedItems.map((item) =>
          orderItemRepository.create({
            ...item,
            orderId: order.id,
          }),
        ),
      );

      return order.id;
    });

    const order = await this.getOrderById(bakeryId, orderId);
    const settings = await this.bakerySettingsRepository.findOne({
      where: { bakeryId },
    });

    if (order.customer?.email) {
      await this.notificationService.sendOrderConfirmationEmail({
        to: order.customer.email,
        customerName: order.customer.name,
        orderNumber: order.orderNumber,
        totalAmount: Number(order.totalAmount),
        currency: settings?.currency ?? 'USD',
      });
    }

    return order;
  }

  async listOrders(bakeryId: string, query: ListOrdersDto): Promise<Order[]> {
    const qb = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.items', 'items')
      .where('order.bakeryId = :bakeryId', { bakeryId })
      .andWhere('order.deletedAt IS NULL');

    if (query.status) {
      qb.andWhere('order.status = :status', {
        status: query.status,
      });
    }

    if (query.paymentStatus) {
      qb.andWhere('order.paymentStatus = :paymentStatus', {
        paymentStatus: query.paymentStatus,
      });
    }

    if (query.customerId) {
      qb.andWhere('order.customerId = :customerId', {
        customerId: query.customerId,
      });
    }

    if (query.orderNumber) {
      qb.andWhere('LOWER(order.orderNumber) LIKE :orderNumber', {
        orderNumber: `%${query.orderNumber.trim().toLowerCase()}%`,
      });
    }

    if (query.dateFrom) {
      qb.andWhere('order.placedAt >= :dateFrom', {
        dateFrom: query.dateFrom,
      });
    }

    if (query.dateTo) {
      qb.andWhere('order.placedAt <= :dateTo', {
        dateTo: query.dateTo,
      });
    }

    qb.orderBy('order.placedAt', 'DESC');

    return qb.getMany();
  }

  async getOrderById(bakeryId: string, orderId: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: {
        id: orderId,
        bakeryId,
      },
      relations: {
        customer: true,
        items: {
          product: true,
          productVariant: true,
        },
        payments: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async updateOrderStatus(
    bakeryId: string,
    orderId: string,
    dto: UpdateOrderStatusDto,
  ): Promise<Order> {
    const order = await this.getOrderById(bakeryId, orderId);

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cancelled orders cannot be updated');
    }

    if (
      order.status === OrderStatus.COMPLETED &&
      dto.status !== OrderStatus.COMPLETED
    ) {
      throw new BadRequestException('Completed orders cannot move backwards');
    }

    order.status = dto.status;
    await this.orderRepository.save(order);

    const updatedOrder = await this.getOrderById(bakeryId, orderId);

    if (updatedOrder.customer?.email) {
      await this.notificationService.sendOrderStatusUpdateEmail({
        to: updatedOrder.customer.email,
        customerName: updatedOrder.customer.name,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
      });
    }

    return updatedOrder;
  }

  async cancelOrder(
    bakeryId: string,
    orderId: string,
    dto: CancelOrderDto,
  ): Promise<Order> {
    await this.dataSource.transaction(async (manager) => {
      const orderRepository = manager.getRepository(Order);
      const variantRepository = manager.getRepository(ProductVariant);

      const order = await orderRepository.findOne({
        where: {
          id: orderId,
          bakeryId,
        },
        relations: {
          items: true,
        },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException('Order is already cancelled');
      }

      if (order.status === OrderStatus.COMPLETED) {
        throw new BadRequestException('Completed orders cannot be cancelled');
      }

      for (const item of order.items) {
        if (item.productVariantId) {
          const variant = await variantRepository.findOne({
            where: {
              id: item.productVariantId,
            },
          });

          if (variant) {
            variant.stockQuantity += item.quantity;
            await variantRepository.save(variant);
          }
        }
      }

      order.status = OrderStatus.CANCELLED;

      if (
        order.paymentStatus === PaymentStatus.PENDING ||
        order.paymentStatus === PaymentStatus.AUTHORIZED
      ) {
        order.paymentStatus = PaymentStatus.CANCELLED;
      }

      if (dto.reason) {
        const cancellationNote = `Cancellation reason: ${dto.reason.trim()}`;
        order.notes = order.notes
          ? `${order.notes}\n${cancellationNote}`
          : cancellationNote;
      }

      await orderRepository.save(order);
    });

    const cancelledOrder = await this.getOrderById(bakeryId, orderId);

    if (cancelledOrder.customer?.email) {
      await this.notificationService.sendOrderStatusUpdateEmail({
        to: cancelledOrder.customer.email,
        customerName: cancelledOrder.customer.name,
        orderNumber: cancelledOrder.orderNumber,
        status: cancelledOrder.status,
      });
    }

    return cancelledOrder;
  }

  private generateOrderNumber(prefix: string): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = randomInt(100000, 999999);
    return `${prefix.toUpperCase()}-${date}-${suffix}`;
  }

  private roundAmount(value: number): number {
    return Number(value.toFixed(2));
  }
}
