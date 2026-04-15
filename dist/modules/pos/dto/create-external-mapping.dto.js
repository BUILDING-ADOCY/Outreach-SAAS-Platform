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
exports.CreateExternalMappingDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const external_mapping_entity_enum_1 = require("../../../common/enums/external-mapping-entity.enum");
class CreateExternalMappingDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { connectionId: { required: true, type: () => String, format: "uuid" }, entityType: { required: true, enum: require("../../../common/enums/external-mapping-entity.enum").ExternalMappingEntity }, entityId: { required: true, type: () => String, format: "uuid" }, externalId: { required: true, type: () => String, minLength: 1, maxLength: 160 }, metadata: { required: false, type: () => Object } };
    }
}
exports.CreateExternalMappingDto = CreateExternalMappingDto;
__decorate([
    (0, swagger_1.ApiProperty)({ format: 'uuid' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateExternalMappingDto.prototype, "connectionId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: external_mapping_entity_enum_1.ExternalMappingEntity }),
    (0, class_validator_1.IsEnum)(external_mapping_entity_enum_1.ExternalMappingEntity),
    __metadata("design:type", String)
], CreateExternalMappingDto.prototype, "entityType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ format: 'uuid' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateExternalMappingDto.prototype, "entityId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'external_123' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 160),
    __metadata("design:type", String)
], CreateExternalMappingDto.prototype, "externalId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: Object }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], CreateExternalMappingDto.prototype, "metadata", void 0);
