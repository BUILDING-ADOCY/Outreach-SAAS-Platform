"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StripeStrategy = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const payment_provider_enum_1 = require("../../../common/enums/payment-provider.enum");
const payment_status_enum_1 = require("../../../common/enums/payment-status.enum");
let StripeStrategy = class StripeStrategy {
    constructor() {
        this.provider = payment_provider_enum_1.PaymentProvider.STRIPE;
    }
    createPaymentIntent(input) {
        const providerPaymentId = `pi_${(0, crypto_1.randomUUID)().replace(/-/g, '').slice(0, 24)}`;
        return Promise.resolve({
            providerPaymentId,
            clientSecret: `stripe_secret_${providerPaymentId}`,
            status: payment_status_enum_1.PaymentStatus.PENDING,
            metadata: {
                gateway: 'stripe',
                orderId: input.orderId,
            },
        });
    }
    verifyPayment(input) {
        const verified = input.successful ?? input.providerPaymentId.startsWith('pi_');
        return Promise.resolve({
            verified,
            status: verified ? payment_status_enum_1.PaymentStatus.PAID : payment_status_enum_1.PaymentStatus.FAILED,
            paidAt: verified ? new Date() : undefined,
            metadata: {
                gateway: 'stripe',
            },
        });
    }
    refundPayment(input) {
        return Promise.resolve({
            status: payment_status_enum_1.PaymentStatus.REFUNDED,
            refundedAt: new Date(),
            metadata: {
                gateway: 'stripe',
                amount: input.amount,
                reason: input.reason ?? null,
            },
        });
    }
};
exports.StripeStrategy = StripeStrategy;
exports.StripeStrategy = StripeStrategy = __decorate([
    (0, common_1.Injectable)()
], StripeStrategy);
