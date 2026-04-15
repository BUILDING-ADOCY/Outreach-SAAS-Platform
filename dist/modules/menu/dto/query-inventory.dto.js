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
exports.QueryInventoryDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const inventory_stock_status_enum_1 = require("../../../common/enums/inventory-stock-status.enum");
class QueryInventoryDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { categoryId: { required: false, type: () => String, format: "uuid" }, published: { required: false, type: () => Boolean }, available: { required: false, type: () => Boolean }, stockStatus: { required: false, enum: require("../../../common/enums/inventory-stock-status.enum").InventoryStockStatus }, search: { required: false, type: () => String, minLength: 1, maxLength: 100 } };
    }
}
exports.QueryInventoryDto = QueryInventoryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: '4d7dd0ef-0d6b-4a36-98b6-1177a7d1db96',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "categoryId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], QueryInventoryDto.prototype, "published", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], QueryInventoryDto.prototype, "available", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        enum: inventory_stock_status_enum_1.InventoryStockStatus,
        example: inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(inventory_stock_status_enum_1.InventoryStockStatus),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "stockStatus", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'croissant' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 100),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "search", void 0);
