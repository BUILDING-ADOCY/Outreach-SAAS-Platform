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
exports.UploadInventoryFileDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const inventory_upload_type_enum_1 = require("../../../common/enums/inventory-upload-type.enum");
class UploadInventoryFileDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { file: { required: true, type: () => Object }, uploadType: { required: false, enum: require("../../../common/enums/inventory-upload-type.enum").InventoryUploadType }, autoDetectType: { required: false, type: () => Boolean }, note: { required: false, type: () => String, minLength: 1, maxLength: 500 } };
    }
}
exports.UploadInventoryFileDto = UploadInventoryFileDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        type: 'string',
        format: 'binary',
    }),
    __metadata("design:type", Object)
], UploadInventoryFileDto.prototype, "file", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        enum: inventory_upload_type_enum_1.InventoryUploadType,
        example: inventory_upload_type_enum_1.InventoryUploadType.STOCK_INWARD,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(inventory_upload_type_enum_1.InventoryUploadType),
    __metadata("design:type", String)
], UploadInventoryFileDto.prototype, "uploadType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: true,
        description: 'Infer upload type from headers when an explicit type is not supplied.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UploadInventoryFileDto.prototype, "autoDetectType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Morning GRN from commissary supplier',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 500),
    __metadata("design:type", String)
], UploadInventoryFileDto.prototype, "note", void 0);
