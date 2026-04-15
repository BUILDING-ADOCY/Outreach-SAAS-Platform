"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const order_status_enum_1 = require("../../common/enums/order-status.enum");
const payment_provider_enum_1 = require("../../common/enums/payment-provider.enum");
const payment_status_enum_1 = require("../../common/enums/payment-status.enum");
const audit_service_1 = require("../audit/audit.service");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const observability_service_1 = require("../observability/observability.service");
const order_entity_1 = require("../order/entities/order.entity");
const payment_entity_1 = require("./entities/payment.entity");
const payment_webhook_event_entity_1 = require("./entities/payment-webhook-event.entity");
const refund_entity_1 = require("./entities/refund.entity");
const razorpay_strategy_1 = require("./strategies/razorpay.strategy");
const square_strategy_1 = require("./strategies/square.strategy");
const stripe_strategy_1 = require("./strategies/stripe.strategy");
let PaymentService = class PaymentService {
    constructor(dataSource, paymentRepository, refundRepository, paymentWebhookEventRepository, orderRepository, bakerySettingsRepository, configService, auditService, observabilityService, stripeStrategy, squareStrategy, razorpayStrategy) {
        this.dataSource = dataSource;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.paymentWebhookEventRepository = paymentWebhookEventRepository;
        this.orderRepository = orderRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.configService = configService;
        this.auditService = auditService;
        this.observabilityService = observabilityService;
        this.strategies = new Map([
            [stripeStrategy.provider, stripeStrategy],
            [squareStrategy.provider, squareStrategy],
            [razorpayStrategy.provider, razorpayStrategy],
        ]);
    }
    async createPaymentIntent(bakeryId, dto, actorIdentityUserId, correlationId) {
        return this.observabilityService.trace('payments.create_intent', {
            bakeryId,
            provider: dto.provider,
        }, async () => {
            if (dto.provider === payment_provider_enum_1.PaymentProvider.CASH) {
                throw new common_1.BadRequestException('Cash payments do not support payment intents');
            }
            const order = await this.orderRepository.findOne({
                where: {
                    id: dto.orderId,
                    bakeryId,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('Order not found');
            }
            if (order.paymentStatus === payment_status_enum_1.PaymentStatus.PAID) {
                throw new common_1.BadRequestException('Order has already been paid');
            }
            const bakerySettings = await this.bakerySettingsRepository.findOne({
                where: {
                    bakeryId,
                },
            });
            if (!bakerySettings) {
                throw new common_1.NotFoundException('Bakery settings not found');
            }
            const strategy = this.resolveStrategy(dto.provider);
            const amount = Number(order.totalAmount);
            const gateway = await strategy.createPaymentIntent({
                orderId: order.id,
                amount,
                currency: bakerySettings.currency,
                metadata: dto.metadata,
            });
            const payment = await this.paymentRepository.save(this.paymentRepository.create({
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
            }));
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
        });
    }
    async verifyPayment(bakeryId, dto, actorIdentityUserId, correlationId) {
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
            throw new common_1.NotFoundException('Payment not found');
        }
        const strategy = this.resolveStrategy(payment.provider);
        const verification = await strategy.verifyPayment({
            providerPaymentId: dto.providerPaymentId ?? payment.providerPaymentId ?? '',
            amount: Number(payment.amount),
            successful: dto.successful,
            metadata: dto.metadata,
        });
        const verifiedPayment = await this.applyVerification(bakeryId, payment.id, verification, dto);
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
    async refundPayment(bakeryId, dto, actorIdentityUserId, correlationId) {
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
            throw new common_1.NotFoundException('Payment not found');
        }
        if (payment.status !== payment_status_enum_1.PaymentStatus.PAID &&
            payment.status !== payment_status_enum_1.PaymentStatus.AUTHORIZED) {
            throw new common_1.BadRequestException('Only paid or authorized payments can be refunded');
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
            const paymentRepository = manager.getRepository(payment_entity_1.Payment);
            const orderRepository = manager.getRepository(order_entity_1.Order);
            const refundRepository = manager.getRepository(refund_entity_1.Refund);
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
                throw new common_1.NotFoundException('Payment not found');
            }
            managedPayment.status = refund.status;
            managedPayment.metadata = {
                ...(managedPayment.metadata ?? {}),
                refund: {
                    amount,
                    reason: dto.reason ?? null,
                    refundedAt: refund.refundedAt?.toISOString() ?? new Date().toISOString(),
                },
                ...(refund.metadata ?? {}),
            };
            await paymentRepository.save(managedPayment);
            await refundRepository.save(refundRepository.create({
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
            }));
            managedPayment.order.paymentStatus = payment_status_enum_1.PaymentStatus.REFUNDED;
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
    async processStripeWebhook(input) {
        return this.observabilityService.trace('payments.webhook.stripe', {
            provider: payment_provider_enum_1.PaymentProvider.STRIPE,
        }, async () => {
            const event = input.payload;
            const eventId = event.id;
            const eventType = event.type;
            if (!eventId || !eventType) {
                throw new common_1.BadRequestException('Webhook payload is missing event metadata');
            }
            this.verifyStripeWebhookSignature(input.signature, input.rawBody);
            const existing = await this.paymentWebhookEventRepository.findOne({
                where: {
                    provider: payment_provider_enum_1.PaymentProvider.STRIPE,
                    externalEventId: eventId,
                },
            });
            if (existing?.processingStatus === 'PROCESSED') {
                this.observabilityService.recordWebhook(payment_provider_enum_1.PaymentProvider.STRIPE, eventType, 'replayed');
                return {
                    replayed: true,
                    eventId,
                    eventType,
                };
            }
            const storedEvent = existing ??
                (await this.paymentWebhookEventRepository.save(this.paymentWebhookEventRepository.create({
                    provider: payment_provider_enum_1.PaymentProvider.STRIPE,
                    externalEventId: eventId,
                    eventType,
                    signatureVerified: true,
                    processingStatus: 'RECEIVED',
                    correlationId: input.correlationId ?? null,
                    payload: input.payload,
                })));
            try {
                const providerPaymentId = event.data?.object?.id;
                if (!providerPaymentId) {
                    storedEvent.processingStatus = 'IGNORED';
                    storedEvent.processedAt = new Date();
                    await this.paymentWebhookEventRepository.save(storedEvent);
                    this.observabilityService.recordWebhook(payment_provider_enum_1.PaymentProvider.STRIPE, eventType, 'ignored');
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
                    this.observabilityService.recordWebhook(payment_provider_enum_1.PaymentProvider.STRIPE, eventType, 'ignored');
                    return {
                        ignored: true,
                        eventId,
                        eventType,
                    };
                }
                const payment = await this.findPaymentByProviderPaymentId(payment_provider_enum_1.PaymentProvider.STRIPE, providerPaymentId);
                if (!payment) {
                    throw new common_1.NotFoundException(`No payment matches provider payment id ${providerPaymentId}`);
                }
                await this.applyVerification(payment.bakeryId, payment.id, verification, {
                    paymentId: payment.id,
                    providerPaymentId,
                    successful: verification.verified,
                    metadata: {
                        webhookEventId: eventId,
                        webhookEventType: eventType,
                    },
                });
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
                this.observabilityService.recordWebhook(payment_provider_enum_1.PaymentProvider.STRIPE, eventType, 'processed');
                return {
                    processed: true,
                    eventId,
                    eventType,
                    paymentId: payment.id,
                };
            }
            catch (error) {
                storedEvent.processingStatus = 'FAILED';
                storedEvent.errorMessage =
                    error instanceof Error ? error.message : 'Webhook failed';
                storedEvent.processedAt = new Date();
                await this.paymentWebhookEventRepository.save(storedEvent);
                this.observabilityService.recordWebhook(payment_provider_enum_1.PaymentProvider.STRIPE, eventType, 'failed');
                throw error;
            }
        });
    }
    async listOrderPayments(bakeryId, orderId) {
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
    async getPaymentById(bakeryId, paymentId) {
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
            throw new common_1.NotFoundException('Payment not found');
        }
        return payment;
    }
    async applyVerification(bakeryId, paymentId, verification, dto) {
        const savedPaymentId = await this.dataSource.transaction(async (manager) => {
            const paymentRepository = manager.getRepository(payment_entity_1.Payment);
            const orderRepository = manager.getRepository(order_entity_1.Order);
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
                throw new common_1.NotFoundException('Payment not found');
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
            if (verification.status === payment_status_enum_1.PaymentStatus.PAID) {
                payment.order.paymentStatus = payment_status_enum_1.PaymentStatus.PAID;
                if (payment.order.status === order_status_enum_1.OrderStatus.PENDING) {
                    payment.order.status = order_status_enum_1.OrderStatus.CONFIRMED;
                }
            }
            else if (verification.status === payment_status_enum_1.PaymentStatus.AUTHORIZED) {
                payment.order.paymentStatus = payment_status_enum_1.PaymentStatus.AUTHORIZED;
            }
            else if (verification.status === payment_status_enum_1.PaymentStatus.REFUNDED) {
                payment.order.paymentStatus = payment_status_enum_1.PaymentStatus.REFUNDED;
            }
            else {
                payment.order.paymentStatus = payment_status_enum_1.PaymentStatus.FAILED;
            }
            await orderRepository.save(payment.order);
            return payment.id;
        });
        return this.getPaymentById(bakeryId, savedPaymentId);
    }
    resolveStrategy(provider) {
        const strategy = this.strategies.get(provider);
        if (!strategy) {
            throw new common_1.BadRequestException(`Payment provider ${provider} is not supported`);
        }
        return strategy;
    }
    verifyStripeWebhookSignature(signature, rawBody) {
        const secret = this.configService.get('app.payments.stripeWebhookSecret', '');
        if (!secret) {
            throw new common_1.ServiceUnavailableException('Stripe webhook secret is not configured');
        }
        if (!signature || !rawBody) {
            throw new common_1.BadRequestException('Stripe webhook signature is missing');
        }
        const values = new Map();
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
            throw new common_1.BadRequestException('Stripe webhook signature is malformed');
        }
        const ageSeconds = Math.abs(Date.now() - Number(timestamp) * 1000) / 1000;
        if (Number.isNaN(ageSeconds) || ageSeconds > 300) {
            throw new common_1.BadRequestException('Stripe webhook signature has expired');
        }
        const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
        const expectedSignature = (0, crypto_1.createHmac)('sha256', secret)
            .update(signedPayload)
            .digest('hex');
        const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
        const verified = signatures.some((candidate) => {
            const candidateBuffer = Buffer.from(candidate, 'utf8');
            if (candidateBuffer.length !== expectedBuffer.length) {
                return false;
            }
            return (0, crypto_1.timingSafeEqual)(candidateBuffer, expectedBuffer);
        });
        if (!verified) {
            throw new common_1.BadRequestException('Stripe webhook signature is invalid');
        }
    }
    mapStripeEventToVerification(event) {
        switch (event.type) {
            case 'payment_intent.succeeded':
                return {
                    verified: true,
                    status: payment_status_enum_1.PaymentStatus.PAID,
                    paidAt: new Date(),
                    metadata: {
                        providerStatus: event.data?.object?.status ?? 'succeeded',
                    },
                };
            case 'payment_intent.requires_capture':
                return {
                    verified: true,
                    status: payment_status_enum_1.PaymentStatus.AUTHORIZED,
                    metadata: {
                        providerStatus: event.data?.object?.status ?? 'requires_capture',
                    },
                };
            case 'payment_intent.payment_failed':
                return {
                    verified: false,
                    status: payment_status_enum_1.PaymentStatus.FAILED,
                    metadata: {
                        providerStatus: event.data?.object?.status ?? 'payment_failed',
                    },
                };
            case 'charge.refunded':
                return {
                    verified: true,
                    status: payment_status_enum_1.PaymentStatus.REFUNDED,
                    metadata: {
                        providerStatus: event.data?.object?.status ?? 'refunded',
                    },
                };
            default:
                return null;
        }
    }
    async findPaymentByProviderPaymentId(provider, providerPaymentId) {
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
};
exports.PaymentService = PaymentService;
exports.PaymentService = PaymentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(2, (0, typeorm_1.InjectRepository)(refund_entity_1.Refund)),
    __param(3, (0, typeorm_1.InjectRepository)(payment_webhook_event_entity_1.PaymentWebhookEvent)),
    __param(4, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(5, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService,
        audit_service_1.AuditService,
        observability_service_1.ObservabilityService,
        stripe_strategy_1.StripeStrategy,
        square_strategy_1.SquareStrategy,
        razorpay_strategy_1.RazorpayStrategy])
], PaymentService);
