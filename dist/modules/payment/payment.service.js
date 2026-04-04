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
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const payment_provider_enum_1 = require("../../common/enums/payment-provider.enum");
const payment_status_enum_1 = require("../../common/enums/payment-status.enum");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const order_entity_1 = require("../order/entities/order.entity");
const payment_entity_1 = require("./entities/payment.entity");
const razorpay_strategy_1 = require("./strategies/razorpay.strategy");
const square_strategy_1 = require("./strategies/square.strategy");
const stripe_strategy_1 = require("./strategies/stripe.strategy");
let PaymentService = class PaymentService {
    constructor(dataSource, paymentRepository, orderRepository, bakerySettingsRepository, stripeStrategy, squareStrategy, razorpayStrategy) {
        this.dataSource = dataSource;
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.strategies = new Map([
            [stripeStrategy.provider, stripeStrategy],
            [squareStrategy.provider, squareStrategy],
            [razorpayStrategy.provider, razorpayStrategy],
        ]);
    }
    async createPaymentIntent(bakeryId, dto) {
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
        return {
            payment,
            gateway,
        };
    }
    async verifyPayment(bakeryId, dto) {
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
        return this.applyVerification(bakeryId, payment.id, verification, dto);
    }
    async refundPayment(bakeryId, dto) {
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
            managedPayment.order.paymentStatus = payment_status_enum_1.PaymentStatus.REFUNDED;
            await orderRepository.save(managedPayment.order);
            return managedPayment.id;
        });
        return this.getPaymentById(bakeryId, paymentId);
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
            }
            else if (verification.status === payment_status_enum_1.PaymentStatus.AUTHORIZED) {
                payment.order.paymentStatus = payment_status_enum_1.PaymentStatus.AUTHORIZED;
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
};
exports.PaymentService = PaymentService;
exports.PaymentService = PaymentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(2, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(3, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        stripe_strategy_1.StripeStrategy,
        square_strategy_1.SquareStrategy,
        razorpay_strategy_1.RazorpayStrategy])
], PaymentService);
