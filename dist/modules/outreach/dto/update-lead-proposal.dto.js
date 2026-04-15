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
exports.UpdateLeadProposalDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const lead_package_tier_enum_1 = require("../../../common/enums/lead-package-tier.enum");
const lead_proposal_status_enum_1 = require("../../../common/enums/lead-proposal-status.enum");
class UpdateLeadProposalDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { packageTier: { required: false, enum: require("../../../common/enums/lead-package-tier.enum").LeadPackageTier }, status: { required: false, enum: require("../../../common/enums/lead-proposal-status.enum").LeadProposalStatus }, price: { required: false, type: () => Number, minimum: 0 }, summary: { required: false, type: () => String, minLength: 2, maxLength: 4000 }, sentAt: { required: false, type: () => String }, respondedAt: { required: false, type: () => String } };
    }
}
exports.UpdateLeadProposalDto = UpdateLeadProposalDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_package_tier_enum_1.LeadPackageTier }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_package_tier_enum_1.LeadPackageTier),
    __metadata("design:type", String)
], UpdateLeadProposalDto.prototype, "packageTier", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: lead_proposal_status_enum_1.LeadProposalStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(lead_proposal_status_enum_1.LeadProposalStatus),
    __metadata("design:type", String)
], UpdateLeadProposalDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1499, minimum: 0 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], UpdateLeadProposalDto.prototype, "price", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Starter website, menu import, and brand refresh.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 4000),
    __metadata("design:type", String)
], UpdateLeadProposalDto.prototype, "summary", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-04-06T10:00:00.000Z' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateLeadProposalDto.prototype, "sentAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-04-07T14:15:00.000Z' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateLeadProposalDto.prototype, "respondedAt", void 0);
