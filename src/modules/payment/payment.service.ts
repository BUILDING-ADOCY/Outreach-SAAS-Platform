import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { createHmac, timingSafeEqual } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentProvider } from '../../common/enums/payment-provider.enum';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { AuditService } from '../audit/audit.service';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { ObservabilityService } from '../observability/observability.service';
import { Order } from '../order/entities/order.entity';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Payment } from './entities/payment.entity';
import { PaymentWebhookEvent } from './entities/payment-webhook-event.entity';
import { Refund } from './entities/refund.entity';
import { RazorpayStrategy } from './strategies/razorpay.strategy';
import { SquareStrategy } from './strategies/square.strategy';
import { StripeStrategy } from './strategies/stripe.strategy';
import {
  PaymentStrategy,
  PaymentVerificationResult,
} from './strategies/payment-strategy.interface';

type StripeWebhookPayload = {
  id?: string;
  type?: string;
  data?: {
    object?: {
      id?: string;
      metadata?: Record<string, unknown>;
      status?: string;
    };
  };
};

@Injectable()
export class PaymentService {
  private readonly strategies: Map<PaymentProvider, PaymentStrategy>;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Refund)
    private readonly refundRepository: Repository<Refund>,
    @InjectRepository(PaymentWebhookEvent)
    private readonly paymentWebhookEventRepository: Repository<PaymentWebhookEvent>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly observabilityService: ObservabilityService,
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

  async createPaymentIntent(
    bakeryId: string,
    dto: CreatePaymentIntentDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ) {
    return this.observabilityService.trace(
      'payments.create_intent',
      {
        bakeryId,
        provider: dto.provider,
      },
      async () => {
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

        await this.auditService.record({
          bakeryId,
          actorIdentityUserId: actorIdentityUserId ?? null,
          action: 'payment.intent.created',
          entityType: 'payment',
          entityId: payment.id,
          correlationId: correlationId ?? null,
          afterSnapshot: {
            provider: payment.provider,
            providerPaymentId: payment.providerPaymentId,
            amount,
            orderId: order.id,
          },
        });

        return {
          payment,
          gateway,
        };
      },
    );
  }

  async verifyPayment(
    bakeryId: string,
    dto: VerifyPaymentDto,
    actorIdentityUserId?: string,
    correlationId?: string,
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

    const verifiedPayment = await this.applyVerification(
      bakeryId,
      payment.id,
      verification,
      dto,
    );

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'payment.verified',
      entityType: 'payment',
      entityId: verifiedPayment.id,
      correlationId: correlationId ?? null,
      beforeSnapshot: {
        status: payment.status,
        paymentStatus: payment.order.paymentStatus,
      },
      afterSnapshot: {
        status: verifiedPayment.status,
        paymentStatus: verifiedPayment.order.paymentStatus,
      },
    });

    return verifiedPayment;
  }

  async refundPayment(
    bakeryId: string,
    dto: RefundPaymentDto,
    actorIdentityUserId?: string,
    correlationId?: string,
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
      const refundRepository = manager.getRepository(Refund);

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
      await refundRepository.save(
        refundRepository.create({
          bakeryId,
          orderId: managedPayment.orderId,
          paymentId: managedPayment.id,
          provider: managedPayment.provider,
          providerRefundId: refund.providerRefundId ?? null,
          amount,
          currency: managedPayment.currency,
          reason: dto.reason ?? null,
          metadata: refund.metadata ?? null,
          refundedAt: refund.refundedAt ?? new Date(),
        }),
      );

      managedPayment.order.paymentStatus = PaymentStatus.REFUNDED;
      await orderRepository.save(managedPayment.order);

      return managedPayment.id;
    });

    const refundedPayment = await this.getPaymentById(bakeryId, paymentId);

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'payment.refunded',
      entityType: 'payment',
      entityId: refundedPayment.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        status: refundedPayment.status,
        amount,
      },
      metadata: {
        reason: dto.reason ?? null,
      },
    });

    return refundedPayment;
  }

  async processStripeWebhook(input: {
    signature?: string;
    rawBody?: Buffer;
    payload: Record<string, unknown>;
    correlationId?: string;
  }) {
    return this.observabilityService.trace(
      'payments.webhook.stripe',
      {
        provider: PaymentProvider.STRIPE,
      },
      async () => {
        const event = input.payload as StripeWebhookPayload;
        const eventId = event.id;
        const eventType = event.type;

        if (!eventId || !eventType) {
          throw new BadRequestException(
            'Webhook payload is missing event metadata',
          );
        }

        this.verifyStripeWebhookSignature(input.signature, input.rawBody);

        const existing = await this.paymentWebhookEventRepository.findOne({
          where: {
            provider: PaymentProvider.STRIPE,
            externalEventId: eventId,
          },
        });

        if (existing?.processingStatus === 'PROCESSED') {
          this.observabilityService.recordWebhook(
            PaymentProvider.STRIPE,
            eventType,
            'replayed',
          );

          return {
            replayed: true,
            eventId,
            eventType,
          };
        }

        const storedEvent =
          existing ??
          (await this.paymentWebhookEventRepository.save(
            this.paymentWebhookEventRepository.create({
              provider: PaymentProvider.STRIPE,
              externalEventId: eventId,
              eventType,
              signatureVerified: true,
              processingStatus: 'RECEIVED',
              correlationId: input.correlationId ?? null,
              payload: input.payload,
            }),
          ));

        try {
          const providerPaymentId = event.data?.object?.id;

          if (!providerPaymentId) {
            storedEvent.processingStatus = 'IGNORED';
            storedEvent.processedAt = new Date();
            await this.paymentWebhookEventRepository.save(storedEvent);
            this.observabilityService.recordWebhook(
              PaymentProvider.STRIPE,
              eventType,
              'ignored',
            );
            return {
              ignored: true,
              eventId,
              eventType,
            };
          }

          const verification = this.mapStripeEventToVerification(event);
          if (!verification) {
            storedEvent.processingStatus = 'IGNORED';
            storedEvent.processedAt = new Date();
            await this.paymentWebhookEventRepository.save(storedEvent);
            this.observabilityService.recordWebhook(
              PaymentProvider.STRIPE,
              eventType,
              'ignored',
            );
            return {
              ignored: true,
              eventId,
              eventType,
            };
          }

          const payment = await this.findPaymentByProviderPaymentId(
            PaymentProvider.STRIPE,
            providerPaymentId,
          );

          if (!payment) {
            throw new NotFoundException(
              `No payment matches provider payment id ${providerPaymentId}`,
            );
          }

          await this.applyVerification(
            payment.bakeryId,
            payment.id,
            verification,
            {
              paymentId: payment.id,
              providerPaymentId,
              successful: verification.verified,
              metadata: {
                webhookEventId: eventId,
                webhookEventType: eventType,
              },
            },
          );

          storedEvent.bakeryId = payment.bakeryId;
          storedEvent.paymentId = payment.id;
          storedEvent.processingStatus = 'PROCESSED';
          storedEvent.processedAt = new Date();
          await this.paymentWebhookEventRepository.save(storedEvent);

          await this.auditService.record({
            bakeryId: payment.bakeryId,
            action: 'payment.webhook.processed',
            entityType: 'payment',
            entityId: payment.id,
            correlationId: input.correlationId ?? null,
            afterSnapshot: {
              eventId,
              eventType,
              providerPaymentId,
              status: verification.status,
            },
          });

          this.observabilityService.recordWebhook(
            PaymentProvider.STRIPE,
            eventType,
            'processed',
          );

          return {
            processed: true,
            eventId,
            eventType,
            paymentId: payment.id,
          };
        } catch (error) {
          storedEvent.processingStatus = 'FAILED';
          storedEvent.errorMessage =
            error instanceof Error ? error.message : 'Webhook failed';
          storedEvent.processedAt = new Date();
          await this.paymentWebhookEventRepository.save(storedEvent);

          this.observabilityService.recordWebhook(
            PaymentProvider.STRIPE,
            eventType,
            'failed',
          );
          throw error;
        }
      },
    );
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
          if (payment.order.status === OrderStatus.PENDING) {
            payment.order.status = OrderStatus.CONFIRMED;
          }
        } else if (verification.status === PaymentStatus.AUTHORIZED) {
          payment.order.paymentStatus = PaymentStatus.AUTHORIZED;
        } else if (verification.status === PaymentStatus.REFUNDED) {
          payment.order.paymentStatus = PaymentStatus.REFUNDED;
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

  private verifyStripeWebhookSignature(
    signature: string | undefined,
    rawBody: Buffer | undefined,
  ): void {
    const secret = this.configService.get<string>(
      'app.payments.stripeWebhookSecret',
      '',
    );

    if (!secret) {
      throw new ServiceUnavailableException(
        'Stripe webhook secret is not configured',
      );
    }

    if (!signature || !rawBody) {
      throw new BadRequestException('Stripe webhook signature is missing');
    }

    const values = new Map<string, string[]>();
    for (const part of signature.split(',')) {
      const [key, value] = part.split('=');
      if (!key || !value) {
        continue;
      }

      const bucket = values.get(key) ?? [];
      bucket.push(value);
      values.set(key, bucket);
    }

    const timestamp = values.get('t')?.[0];
    const signatures = values.get('v1') ?? [];
    if (!timestamp || signatures.length === 0) {
      throw new BadRequestException('Stripe webhook signature is malformed');
    }

    const ageSeconds = Math.abs(Date.now() - Number(timestamp) * 1000) / 1000;
    if (Number.isNaN(ageSeconds) || ageSeconds > 300) {
      throw new BadRequestException('Stripe webhook signature has expired');
    }

    const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
    const expectedSignature = createHmac('sha256', secret)
      .update(signedPayload)
      .digest('hex');

    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
    const verified = signatures.some((candidate) => {
      const candidateBuffer = Buffer.from(candidate, 'utf8');
      if (candidateBuffer.length !== expectedBuffer.length) {
        return false;
      }

      return timingSafeEqual(candidateBuffer, expectedBuffer);
    });

    if (!verified) {
      throw new BadRequestException('Stripe webhook signature is invalid');
    }
  }

  private mapStripeEventToVerification(
    event: StripeWebhookPayload,
  ): PaymentVerificationResult | null {
    switch (event.type) {
      case 'payment_intent.succeeded':
        return {
          verified: true,
          status: PaymentStatus.PAID,
          paidAt: new Date(),
          metadata: {
            providerStatus: event.data?.object?.status ?? 'succeeded',
          },
        };
      case 'payment_intent.requires_capture':
        return {
          verified: true,
          status: PaymentStatus.AUTHORIZED,
          metadata: {
            providerStatus: event.data?.object?.status ?? 'requires_capture',
          },
        };
      case 'payment_intent.payment_failed':
        return {
          verified: false,
          status: PaymentStatus.FAILED,
          metadata: {
            providerStatus: event.data?.object?.status ?? 'payment_failed',
          },
        };
      case 'charge.refunded':
        return {
          verified: true,
          status: PaymentStatus.REFUNDED,
          metadata: {
            providerStatus: event.data?.object?.status ?? 'refunded',
          },
        };
      default:
        return null;
    }
  }

  private async findPaymentByProviderPaymentId(
    provider: PaymentProvider,
    providerPaymentId: string,
  ): Promise<Payment | null> {
    return this.paymentRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.order', 'order')
      .where('payment.provider = :provider', { provider })
      .andWhere('payment.providerPaymentId = :providerPaymentId', {
        providerPaymentId,
      })
      .orderBy('payment.createdAt', 'DESC')
      .getOne();
  }
}
