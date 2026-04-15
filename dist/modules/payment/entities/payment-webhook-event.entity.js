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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentWebhookEvent = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const payment_provider_enum_1 = require("../../../common/enums/payment-provider.enum");
let PaymentWebhookEvent = class PaymentWebhookEvent {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, provider: { required: true, enum: require("../../../common/enums/payment-provider.enum").PaymentProvider }, externalEventId: { required: true, type: () => String }, eventType: { required: true, type: () => String }, bakeryId: { required: true, type: () => String, nullable: true }, paymentId: { required: true, type: () => String, nullable: true }, signatureVerified: { required: true, type: () => Boolean }, processingStatus: { required: true, type: () => Object }, errorMessage: { required: true, type: () => String, nullable: true }, correlationId: { required: true, type: () => String, nullable: true }, payload: { required: true, type: () => Object }, processedAt: { required: true, type: () => Date, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.PaymentWebhookEvent = PaymentWebhookEvent;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], PaymentWebhookEvent.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: payment_provider_enum_1.PaymentProvider,
    }),
    __metadata("design:type", String)
], PaymentWebhookEvent.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 128 }),
    __metadata("design:type", String)
], PaymentWebhookEvent.prototype, "externalEventId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160 }),
    __metadata("design:type", String)
], PaymentWebhookEvent.prototype, "eventType", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], PaymentWebhookEvent.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], PaymentWebhookEvent.prototype, "paymentId", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], PaymentWebhookEvent.prototype, "signatureVerified", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16 }),
    __metadata("design:type", String)
], PaymentWebhookEvent.prototype, "processingStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PaymentWebhookEvent.prototype, "errorMessage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], PaymentWebhookEvent.prototype, "correlationId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb' }),
    __metadata("design:type", Object)
], PaymentWebhookEvent.prototype, "payload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], PaymentWebhookEvent.prototype, "processedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], PaymentWebhookEvent.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], PaymentWebhookEvent.prototype, "updatedAt", void 0);
exports.PaymentWebhookEvent = PaymentWebhookEvent = __decorate([
    (0, typeorm_1.Entity)('payment_webhook_events'),
    (0, typeorm_1.Index)(['provider', 'externalEventId'], { unique: true }),
    (0, typeorm_1.Index)(['processingStatus', 'createdAt'])
], PaymentWebhookEvent);
