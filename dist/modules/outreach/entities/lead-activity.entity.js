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
exports.LeadActivity = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const lead_activity_type_enum_1 = require("../../../common/enums/lead-activity-type.enum");
const lead_entity_1 = require("./lead.entity");
let LeadActivity = class LeadActivity {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, leadId: { required: true, type: () => String }, lead: { required: true, type: () => require("./lead.entity").Lead }, type: { required: true, enum: require("../../../common/enums/lead-activity-type.enum").LeadActivityType }, summary: { required: true, type: () => String }, details: { required: true, type: () => String, nullable: true }, createdByUserId: { required: true, type: () => String, nullable: true }, createdByName: { required: true, type: () => String, nullable: true }, occurredAt: { required: true, type: () => Date }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date }, deletedAt: { required: true, type: () => Date, nullable: true } };
    }
};
exports.LeadActivity = LeadActivity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LeadActivity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], LeadActivity.prototype, "leadId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => lead_entity_1.Lead, (lead) => lead.activities, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'leadId' }),
    __metadata("design:type", lead_entity_1.Lead)
], LeadActivity.prototype, "lead", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: lead_activity_type_enum_1.LeadActivityType,
    }),
    __metadata("design:type", String)
], LeadActivity.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 180 }),
    __metadata("design:type", String)
], LeadActivity.prototype, "summary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], LeadActivity.prototype, "details", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", Object)
], LeadActivity.prototype, "createdByUserId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], LeadActivity.prototype, "createdByName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LeadActivity.prototype, "occurredAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], LeadActivity.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], LeadActivity.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)(),
    __metadata("design:type", Object)
], LeadActivity.prototype, "deletedAt", void 0);
exports.LeadActivity = LeadActivity = __decorate([
    (0, typeorm_1.Entity)('outreach_lead_activities')
], LeadActivity);
