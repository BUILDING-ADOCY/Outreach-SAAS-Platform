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
exports.CreatePosConnectionDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const pos_provider_enum_1 = require("../../../common/enums/pos-provider.enum");
class CreatePosConnectionDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { provider: { required: true, enum: require("../../../common/enums/pos-provider.enum").PosProvider }, displayName: { required: true, type: () => String, minLength: 2, maxLength: 160 }, scopes: { required: false, type: () => String, minLength: 2, maxLength: 255 }, credentials: { required: false, type: () => Object } };
    }
}
exports.CreatePosConnectionDto = CreatePosConnectionDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: pos_provider_enum_1.PosProvider }),
    (0, class_validator_1.IsEnum)(pos_provider_enum_1.PosProvider),
    __metadata("design:type", String)
], CreatePosConnectionDto.prototype, "provider", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Toast - Main Store' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 160),
    __metadata("design:type", String)
], CreatePosConnectionDto.prototype, "displayName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'read:catalog,read:orders' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 255),
    __metadata("design:type", String)
], CreatePosConnectionDto.prototype, "scopes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: Object }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], CreatePosConnectionDto.prototype, "credentials", void 0);
