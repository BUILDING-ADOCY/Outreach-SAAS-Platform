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
exports.Lead = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const digital_presence_status_enum_1 = require("../../../common/enums/digital-presence-status.enum");
const lead_priority_enum_1 = require("../../../common/enums/lead-priority.enum");
const lead_proposal_status_enum_1 = require("../../../common/enums/lead-proposal-status.enum");
const lead_source_enum_1 = require("../../../common/enums/lead-source.enum");
const lead_status_enum_1 = require("../../../common/enums/lead-status.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const lead_activity_entity_1 = require("./lead-activity.entity");
const lead_proposal_entity_1 = require("./lead-proposal.entity");
let Lead = class Lead {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, bakeryName: { required: true, type: () => String }, contactName: { required: true, type: () => String, nullable: true }, email: { required: true, type: () => String, nullable: true }, phone: { required: true, type: () => String, nullable: true }, websiteUrl: { required: true, type: () => String, nullable: true }, socialLinks: { required: true, type: () => Object, nullable: true }, city: { required: true, type: () => String, nullable: true }, state: { required: true, type: () => String, nullable: true }, country: { required: true, type: () => String, nullable: true }, digitalStatus: { required: true, enum: require("../../../common/enums/digital-presence-status.enum").DigitalPresenceStatus }, status: { required: true, enum: require("../../../common/enums/lead-status.enum").LeadStatus }, source: { required: true, enum: require("../../../common/enums/lead-source.enum").LeadSource }, priority: { required: true, enum: require("../../../common/enums/lead-priority.enum").LeadPriority }, assignedRep: { required: true, type: () => String, nullable: true }, websiteAuditSummary: { required: true, type: () => String, nullable: true }, opportunityScore: { required: true, type: () => Number }, tags: { required: true, type: () => [String], nullable: true }, proposalStatus: { required: true, nullable: true, enum: require("../../../common/enums/lead-proposal-status.enum").LeadProposalStatus }, lastContactedAt: { required: true, type: () => Date, nullable: true }, lastActivityAt: { required: true, type: () => Date, nullable: true }, nextFollowUpAt: { required: true, type: () => Date, nullable: true }, activities: { required: true, type: () => [require("./lead-activity.entity").LeadActivity] }, proposals: { required: true, type: () => [require("./lead-proposal.entity").LeadProposal] }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date }, deletedAt: { required: true, type: () => Date, nullable: true } };
    }
};
exports.Lead = Lead;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Lead.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], Lead.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], Lead.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 160 }),
    __metadata("design:type", String)
], Lead.prototype, "bakeryName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "contactName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "phone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "websiteUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "socialLinks", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "city", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "state", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "country", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: digital_presence_status_enum_1.DigitalPresenceStatus,
        default: digital_presence_status_enum_1.DigitalPresenceStatus.NO_WEBSITE,
    }),
    __metadata("design:type", String)
], Lead.prototype, "digitalStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_status_enum_1.LeadStatus,
        default: lead_status_enum_1.LeadStatus.NEW,
    }),
    __metadata("design:type", String)
], Lead.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_source_enum_1.LeadSource,
        default: lead_source_enum_1.LeadSource.MANUAL,
    }),
    __metadata("design:type", String)
], Lead.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_priority_enum_1.LeadPriority,
        default: lead_priority_enum_1.LeadPriority.MEDIUM,
    }),
    __metadata("design:type", String)
], Lead.prototype, "priority", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "assignedRep", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "websiteAuditSummary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], Lead.prototype, "opportunityScore", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'simple-array', nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "tags", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_proposal_status_enum_1.LeadProposalStatus,
        nullable: true,
    }),
    __metadata("design:type", Object)
], Lead.prototype, "proposalStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "lastContactedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "lastActivityAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], Lead.prototype, "nextFollowUpAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => lead_activity_entity_1.LeadActivity, (activity) => activity.lead),
    __metadata("design:type", Array)
], Lead.prototype, "activities", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => lead_proposal_entity_1.LeadProposal, (proposal) => proposal.lead),
    __metadata("design:type", Array)
], Lead.prototype, "proposals", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Lead.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Lead.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)(),
    __metadata("design:type", Object)
], Lead.prototype, "deletedAt", void 0);
exports.Lead = Lead = __decorate([
    (0, typeorm_1.Entity)('outreach_leads'),
    (0, typeorm_1.Index)(['bakeryId', 'status']),
    (0, typeorm_1.Index)(['bakeryId', 'priority'])
], Lead);
