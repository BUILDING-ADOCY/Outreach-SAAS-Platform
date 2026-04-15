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
exports.BakerySettings = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const payment_provider_enum_1 = require("../../../common/enums/payment-provider.enum");
const bakery_entity_1 = require("./bakery.entity");
let BakerySettings = class BakerySettings {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("./bakery.entity").Bakery }, currency: { required: true, type: () => String }, timezone: { required: true, type: () => String }, orderPrefix: { required: true, type: () => String }, allowOnlineOrders: { required: true, type: () => Boolean }, allowCashOnDelivery: { required: true, type: () => Boolean }, defaultPaymentProvider: { required: true, enum: require("../../../common/enums/payment-provider.enum").PaymentProvider }, taxRate: { required: true, type: () => Number }, paymentAccountConfiguredAt: { required: true, type: () => Date, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.BakerySettings = BakerySettings;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], BakerySettings.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], BakerySettings.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => bakery_entity_1.Bakery, (bakery) => bakery.settings, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], BakerySettings.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 3, default: 'USD' }),
    __metadata("design:type", String)
], BakerySettings.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64, default: 'UTC' }),
    __metadata("design:type", String)
], BakerySettings.prototype, "timezone", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 10, default: 'ORD' }),
    __metadata("design:type", String)
], BakerySettings.prototype, "orderPrefix", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: true }),
    __metadata("design:type", Boolean)
], BakerySettings.prototype, "allowOnlineOrders", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: true }),
    __metadata("design:type", Boolean)
], BakerySettings.prototype, "allowCashOnDelivery", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: payment_provider_enum_1.PaymentProvider,
        default: payment_provider_enum_1.PaymentProvider.STRIPE,
    }),
    __metadata("design:type", String)
], BakerySettings.prototype, "defaultPaymentProvider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 5, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], BakerySettings.prototype, "taxRate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], BakerySettings.prototype, "paymentAccountConfiguredAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], BakerySettings.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], BakerySettings.prototype, "updatedAt", void 0);
exports.BakerySettings = BakerySettings = __decorate([
    (0, typeorm_1.Entity)('bakery_settings'),
    (0, typeorm_1.Index)(['bakeryId'], { unique: true })
], BakerySettings);
