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
exports.LeadProposal = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const lead_package_tier_enum_1 = require("../../../common/enums/lead-package-tier.enum");
const lead_proposal_status_enum_1 = require("../../../common/enums/lead-proposal-status.enum");
const lead_entity_1 = require("./lead.entity");
let LeadProposal = class LeadProposal {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, leadId: { required: true, type: () => String }, lead: { required: true, type: () => require("./lead.entity").Lead }, packageTier: { required: true, enum: require("../../../common/enums/lead-package-tier.enum").LeadPackageTier }, status: { required: true, enum: require("../../../common/enums/lead-proposal-status.enum").LeadProposalStatus }, price: { required: true, type: () => Number, nullable: true }, summary: { required: true, type: () => String, nullable: true }, sentAt: { required: true, type: () => Date, nullable: true }, respondedAt: { required: true, type: () => Date, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date }, deletedAt: { required: true, type: () => Date, nullable: true } };
    }
};
exports.LeadProposal = LeadProposal;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LeadProposal.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], LeadProposal.prototype, "leadId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => lead_entity_1.Lead, (lead) => lead.proposals, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'leadId' }),
    __metadata("design:type", lead_entity_1.Lead)
], LeadProposal.prototype, "lead", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_package_tier_enum_1.LeadPackageTier,
    }),
    __metadata("design:type", String)
], LeadProposal.prototype, "packageTier", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_proposal_status_enum_1.LeadProposalStatus,
        default: lead_proposal_status_enum_1.LeadProposalStatus.DRAFT,
    }),
    __metadata("design:type", String)
], LeadProposal.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], LeadProposal.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], LeadProposal.prototype, "summary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], LeadProposal.prototype, "sentAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], LeadProposal.prototype, "respondedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], LeadProposal.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], LeadProposal.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)(),
    __metadata("design:type", Object)
], LeadProposal.prototype, "deletedAt", void 0);
exports.LeadProposal = LeadProposal = __decorate([
    (0, typeorm_1.Entity)('outreach_lead_proposals')
], LeadProposal);
