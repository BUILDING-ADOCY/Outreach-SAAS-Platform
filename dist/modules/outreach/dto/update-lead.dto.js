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
exports.UpdateLeadDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const digital_presence_status_enum_1 = require("../../../common/enums/digital-presence-status.enum");
const lead_priority_enum_1 = require("../../../common/enums/lead-priority.enum");
const lead_source_enum_1 = require("../../../common/enums/lead-source.enum");
const lead_status_enum_1 = require("../../../common/enums/lead-status.enum");
class UpdateLeadDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { bakeryName: { required: false, type: () => String, minLength: 2, maxLength: 160 }, contactName: { required: false, type: () => String, minLength: 2, maxLength: 120 }, email: { required: false, type: () => String, format: "email" }, phone: { required: false, type: () => String, minLength: 7, maxLength: 32 }, websiteUrl: { required: false, type: () => String, format: "uri" }, socialLinks: { required: false, type: () => Object }, city: { required: false, type: () => String, minLength: 2, maxLength: 100 }, state: { required: false, type: () => String, minLength: 2, maxLength: 100 }, country: { required: false, type: () => String, minLength: 2, maxLength: 100 }, digitalStatus: { required: false, enum: require("../../../common/enums/digital-presence-status.enum").DigitalPresenceStatus }, status: { required: false, enum: require("../../../common/enums/lead-status.enum").LeadStatus }, source: { required: false, enum: require("../../../common/enums/lead-source.enum").LeadSource }, priority: { required: false, enum: require("../../../common/enums/lead-priority.enum").LeadPriority }, assignedRep: { required: false, type: () => String, minLength: 2, maxLength: 120 }, websiteAuditSummary: { required: false, type: () => String, minLength: 2, maxLength: 4000 }, opportunityScore: { required: false, type: () => Number, minimum: 0, maximum: 100 }, tags: { required: false, type: () => [String] }, nextFollowUpAt: { required: false, type: () => String } };
    }
}
exports.UpdateLeadDto = UpdateLeadDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Sunrise Bakery' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 160),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "bakeryName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Ava Bennett' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 120),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "contactName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'hello@sunrisebakery.com' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '+14085551234' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(7, 32),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'https://sunrisebakery.com' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUrl)({ require_protocol: true }),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "websiteUrl", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        type: 'object',
        additionalProperties: {
            type: 'string',
        },
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], UpdateLeadDto.prototype, "socialLinks", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Austin' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Texas' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "state", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'United States' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "country", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: digital_presence_status_enum_1.DigitalPresenceStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(digital_presence_status_enum_1.DigitalPresenceStatus),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "digitalStatus", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_status_enum_1.LeadStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_status_enum_1.LeadStatus),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_source_enum_1.LeadSource }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_source_enum_1.LeadSource),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "source", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_priority_enum_1.LeadPriority }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_priority_enum_1.LeadPriority),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Riley from sales' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 120),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "assignedRep", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'No website, only Instagram highlights and a stale maps listing.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 4000),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "websiteAuditSummary", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 72, minimum: 0, maximum: 100 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], UpdateLeadDto.prototype, "opportunityScore", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        type: [String],
        example: ['artisan', 'high-footfall'],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], UpdateLeadDto.prototype, "tags", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-04-10T09:30:00.000Z' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateLeadDto.prototype, "nextFollowUpAt", void 0);
