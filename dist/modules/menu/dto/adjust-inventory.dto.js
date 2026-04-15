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
exports.AdjustInventoryDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const inventory_movement_type_enum_1 = require("../../../common/enums/inventory-movement-type.enum");
class AdjustInventoryDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { locationId: { required: false, type: () => String, format: "uuid" }, type: { required: true, enum: require("../../../common/enums/inventory-movement-type.enum").InventoryMovementType }, quantityChange: { required: true, type: () => Number }, unitCost: { required: false, type: () => Number, minimum: 0 }, reason: { required: false, type: () => String, minLength: 2, maxLength: 255 }, reference: { required: false, type: () => String, minLength: 2, maxLength: 120 }, metadata: { required: false, type: () => Object } };
    }
}
exports.AdjustInventoryDto = AdjustInventoryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: '4d7dd0ef-0d6b-4a36-98b6-1177a7d1db96',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AdjustInventoryDto.prototype, "locationId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: inventory_movement_type_enum_1.InventoryMovementType,
        example: inventory_movement_type_enum_1.InventoryMovementType.RESTOCK,
    }),
    (0, class_validator_1.IsEnum)(inventory_movement_type_enum_1.InventoryMovementType),
    __metadata("design:type", String)
], AdjustInventoryDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 12,
        description: 'Positive numbers add stock and negative numbers deduct stock.',
    }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.NotEquals)(0),
    __metadata("design:type", Number)
], AdjustInventoryDto.prototype, "quantityChange", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 3.25, minimum: 0 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], AdjustInventoryDto.prototype, "unitCost", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Weekly production batch restock.' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 255),
    __metadata("design:type", String)
], AdjustInventoryDto.prototype, "reason", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'PO-1042' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 120),
    __metadata("design:type", String)
], AdjustInventoryDto.prototype, "reference", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        type: 'object',
        additionalProperties: true,
        example: {
            source: 'inventory-console',
        },
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], AdjustInventoryDto.prototype, "metadata", void 0);
