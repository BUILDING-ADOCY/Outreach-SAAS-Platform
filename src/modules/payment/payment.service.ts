import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaymentProvider } from '../../common/enums/payment-provider.enum';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Order } from '../order/entities/order.entity';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Payment } from './entities/payment.entity';
import { RazorpayStrategy } from './strategies/razorpay.strategy';
import { SquareStrategy } from './strategies/square.strategy';
import { StripeStrategy } from './strategies/stripe.strategy';
import {
  PaymentStrategy,
  PaymentVerificationResult,
} from './strategies/payment-strategy.interface';

@Injectable()
export class PaymentService {
  private readonly strategies: Map<PaymentProvider, PaymentStrategy>;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    stripeStrategy: StripeStrategy,
    squareStrategy: SquareStrategy,
    razorpayStrategy: RazorpayStrategy,
  ) {
    this.strategies = new Map<PaymentProvider, PaymentStrategy>([
      [stripeStrategy.provider, stripeStrategy],
      [squareStrategy.provider, squareStrategy],
      [razorpayStrategy.provider, razorpayStrategy],
    ]);
  }

  async createPaymentIntent(bakeryId: string, dto: CreatePaymentIntentDto) {
    if (dto.provider === PaymentProvider.CASH) {
      throw new BadRequestException(
        'Cash payments do not support payment intents',
      );
    }

    const order = await this.orderRepository.findOne({
      where: {
        id: dto.orderId,
        bakeryId,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException('Order has already been paid');
    }

    const bakerySettings = await this.bakerySettingsRepository.findOne({
      where: {
        bakeryId,
      },
    });

    if (!bakerySettings) {
      throw new NotFoundException('Bakery settings not found');
    }

    const strategy = this.resolveStrategy(dto.provider);
    const amount = Number(order.totalAmount);
    const gateway = await strategy.createPaymentIntent({
      orderId: order.id,
      amount,
      currency: bakerySettings.currency,
      metadata: dto.metadata,
    });

    const payment = await this.paymentRepository.save(
      this.paymentRepository.create({
        bakeryId,
        orderId: order.id,
        provider: dto.provider,
        providerPaymentId: gateway.providerPaymentId,
        amount,
        currency: bakerySettings.currency,
        status: gateway.status,
        metadata: {
          ...(dto.metadata ?? {}),
          ...(gateway.metadata ?? {}),
        },
        paidAt: null,
      }),
    );

    return {
      payment,
      gateway,
    };
  }

  async verifyPayment(
    bakeryId: string,
    dto: VerifyPaymentDto,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: {
        id: dto.paymentId,
        bakeryId,
      },
      relations: {
        order: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const strategy = this.resolveStrategy(payment.provider);
    const verification = await strategy.verifyPayment({
      providerPaymentId:
        dto.providerPaymentId ?? payment.providerPaymentId ?? '',
      amount: Number(payment.amount),
      successful: dto.successful,
      metadata: dto.metadata,
    });

    return this.applyVerification(bakeryId, payment.id, verification, dto);
  }

  async refundPayment(
    bakeryId: string,
    dto: RefundPaymentDto,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: {
        id: dto.paymentId,
        bakeryId,
      },
      relations: {
        order: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (
      payment.status !== PaymentStatus.PAID &&
      payment.status !== PaymentStatus.AUTHORIZED
    ) {
      throw new BadRequestException(
        'Only paid or authorized payments can be refunded',
      );
    }

    const amount = dto.amount ?? Number(payment.amount);
    const strategy = this.resolveStrategy(payment.provider);
    const refund = await strategy.refundPayment({
      providerPaymentId: payment.providerPaymentId ?? '',
      amount,
      reason: dto.reason,
      metadata: payment.metadata ?? {},
    });

    const paymentId = await this.dataSource.transaction(async (manager) => {
      const paymentRepository = manager.getRepository(Payment);
      const orderRepository = manager.getRepository(Order);

      const managedPayment = await paymentRepository.findOne({
        where: {
          id: payment.id,
          bakeryId,
        },
        relations: {
          order: true,
        },
      });

      if (!managedPayment) {
        throw new NotFoundException('Payment not found');
      }

      managedPayment.status = refund.status;
      managedPayment.metadata = {
        ...(managedPayment.metadata ?? {}),
        refund: {
          amount,
          reason: dto.reason ?? null,
          refundedAt:
            refund.refundedAt?.toISOString() ?? new Date().toISOString(),
        },
        ...(refund.metadata ?? {}),
      };

      await paymentRepository.save(managedPayment);

      managedPayment.order.paymentStatus = PaymentStatus.REFUNDED;
      await orderRepository.save(managedPayment.order);

      return managedPayment.id;
    });

    return this.getPaymentById(bakeryId, paymentId);
  }

  async listOrderPayments(
    bakeryId: string,
    orderId: string,
  ): Promise<Payment[]> {
    return this.paymentRepository.find({
      where: {
        bakeryId,
        orderId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  private async getPaymentById(
    bakeryId: string,
    paymentId: string,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: {
        id: paymentId,
        bakeryId,
      },
      relations: {
        order: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  private async applyVerification(
    bakeryId: string,
    paymentId: string,
    verification: PaymentVerificationResult,
    dto: VerifyPaymentDto,
  ): Promise<Payment> {
    const savedPaymentId = await this.dataSource.transaction(
      async (manager) => {
        const paymentRepository = manager.getRepository(Payment);
        const orderRepository = manager.getRepository(Order);

        const payment = await paymentRepository.findOne({
          where: {
            id: paymentId,
            bakeryId,
          },
          relations: {
            order: true,
          },
        });

        if (!payment) {
          throw new NotFoundException('Payment not found');
        }

        payment.providerPaymentId =
          dto.providerPaymentId ?? payment.providerPaymentId;
        payment.status = verification.status;
        payment.paidAt = verification.verified
          ? (verification.paidAt ?? new Date())
          : null;
        payment.metadata = {
          ...(payment.metadata ?? {}),
          ...(dto.metadata ?? {}),
          ...(verification.metadata ?? {}),
        };

        await paymentRepository.save(payment);

        if (verification.status === PaymentStatus.PAID) {
          payment.order.paymentStatus = PaymentStatus.PAID;
        } else if (verification.status === PaymentStatus.AUTHORIZED) {
          payment.order.paymentStatus = PaymentStatus.AUTHORIZED;
        } else {
          payment.order.paymentStatus = PaymentStatus.FAILED;
        }

        await orderRepository.save(payment.order);

        return payment.id;
      },
    );

    return this.getPaymentById(bakeryId, savedPaymentId);
  }

  private resolveStrategy(provider: PaymentProvider): PaymentStrategy {
    const strategy = this.strategies.get(provider);

    if (!strategy) {
      throw new BadRequestException(
        `Payment provider ${provider} is not supported`,
      );
    }

    return strategy;
  }
}
