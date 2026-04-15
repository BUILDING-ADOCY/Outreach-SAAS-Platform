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
exports.UpdateBakerySettingsDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const payment_provider_enum_1 = require("../../../common/enums/payment-provider.enum");
class UpdateBakerySettingsDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { currency: { required: false, type: () => String, minLength: 3, maxLength: 3 }, timezone: { required: false, type: () => String, minLength: 2, maxLength: 64 }, orderPrefix: { required: false, type: () => String, minLength: 2, maxLength: 10 }, allowOnlineOrders: { required: false, type: () => Boolean }, allowCashOnDelivery: { required: false, type: () => Boolean }, defaultPaymentProvider: { required: false, enum: require("../../../common/enums/payment-provider.enum").PaymentProvider }, taxRate: { required: false, type: () => Number, minimum: 0, maximum: 100 }, paymentAccountConfiguredAt: { required: false, type: () => String } };
    }
}
exports.UpdateBakerySettingsDto = UpdateBakerySettingsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'USD' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(3, 3),
    __metadata("design:type", String)
], UpdateBakerySettingsDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'America/Los_Angeles' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 64),
    __metadata("design:type", String)
], UpdateBakerySettingsDto.prototype, "timezone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'SCB' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 10),
    __metadata("design:type", String)
], UpdateBakerySettingsDto.prototype, "orderPrefix", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateBakerySettingsDto.prototype, "allowOnlineOrders", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateBakerySettingsDto.prototype, "allowCashOnDelivery", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: payment_provider_enum_1.PaymentProvider }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(payment_provider_enum_1.PaymentProvider),
    __metadata("design:type", String)
], UpdateBakerySettingsDto.prototype, "defaultPaymentProvider", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 8.5, minimum: 0, maximum: 100 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], UpdateBakerySettingsDto.prototype, "taxRate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: '2025-04-07T12:00:00.000Z',
        description: 'Timestamp recorded when the bakery connected its payment account.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateBakerySettingsDto.prototype, "paymentAccountConfiguredAt", void 0);
