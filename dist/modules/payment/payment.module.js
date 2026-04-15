"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bakery_module_1 = require("../bakery/bakery.module");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const order_entity_1 = require("../order/entities/order.entity");
const payment_controller_1 = require("./payment.controller");
const payment_webhook_controller_1 = require("./payment-webhook.controller");
const public_payment_controller_1 = require("./public-payment.controller");
const payment_service_1 = require("./payment.service");
const payment_entity_1 = require("./entities/payment.entity");
const payment_webhook_event_entity_1 = require("./entities/payment-webhook-event.entity");
const refund_entity_1 = require("./entities/refund.entity");
const razorpay_strategy_1 = require("./strategies/razorpay.strategy");
const square_strategy_1 = require("./strategies/square.strategy");
const stripe_strategy_1 = require("./strategies/stripe.strategy");
let PaymentModule = class PaymentModule {
};
exports.PaymentModule = PaymentModule;
exports.PaymentModule = PaymentModule = __decorate([
    (0, common_1.Module)({
        imports: [
            bakery_module_1.BakeryModule,
            typeorm_1.TypeOrmModule.forFeature([
                payment_entity_1.Payment,
                payment_webhook_event_entity_1.PaymentWebhookEvent,
                refund_entity_1.Refund,
                order_entity_1.Order,
                bakery_settings_entity_1.BakerySettings,
            ]),
        ],
        controllers: [
            payment_controller_1.PaymentController,
            payment_webhook_controller_1.PaymentWebhookController,
            public_payment_controller_1.PublicPaymentController,
        ],
        providers: [payment_service_1.PaymentService, stripe_strategy_1.StripeStrategy, square_strategy_1.SquareStrategy, razorpay_strategy_1.RazorpayStrategy],
        exports: [payment_service_1.PaymentService, typeorm_1.TypeOrmModule],
    })
], PaymentModule);
