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
exports.ListLeadsDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const lead_priority_enum_1 = require("../../../common/enums/lead-priority.enum");
const lead_source_enum_1 = require("../../../common/enums/lead-source.enum");
const lead_status_enum_1 = require("../../../common/enums/lead-status.enum");
class ListLeadsDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { search: { required: false, type: () => String, minLength: 1, maxLength: 120 }, status: { required: false, enum: require("../../../common/enums/lead-status.enum").LeadStatus }, priority: { required: false, enum: require("../../../common/enums/lead-priority.enum").LeadPriority }, source: { required: false, enum: require("../../../common/enums/lead-source.enum").LeadSource }, followUpDue: { required: false, type: () => Boolean } };
    }
}
exports.ListLeadsDto = ListLeadsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'sunrise' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 120),
    __metadata("design:type", String)
], ListLeadsDto.prototype, "search", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_status_enum_1.LeadStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_status_enum_1.LeadStatus),
    __metadata("design:type", String)
], ListLeadsDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_priority_enum_1.LeadPriority }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_priority_enum_1.LeadPriority),
    __metadata("design:type", String)
], ListLeadsDto.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_source_enum_1.LeadSource }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_source_enum_1.LeadSource),
    __metadata("design:type", String)
], ListLeadsDto.prototype, "source", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ListLeadsDto.prototype, "followUpDue", void 0);
