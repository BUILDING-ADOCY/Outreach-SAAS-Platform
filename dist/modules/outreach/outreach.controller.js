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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutreachController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const create_lead_activity_dto_1 = require("./dto/create-lead-activity.dto");
const create_lead_dto_1 = require("./dto/create-lead.dto");
const create_lead_proposal_dto_1 = require("./dto/create-lead-proposal.dto");
const list_leads_dto_1 = require("./dto/list-leads.dto");
const update_lead_dto_1 = require("./dto/update-lead.dto");
const update_lead_proposal_dto_1 = require("./dto/update-lead-proposal.dto");
const outreach_service_1 = require("./outreach.service");
let OutreachController = class OutreachController {
    constructor(outreachService) {
        this.outreachService = outreachService;
    }
    async getDashboard(bakeryId) {
        return {
            message: 'Outreach dashboard fetched successfully',
            data: await this.outreachService.getDashboard(bakeryId),
        };
    }
    async listLeads(bakeryId, query) {
        return {
            message: 'Outreach leads fetched successfully',
            data: await this.outreachService.listLeads(bakeryId, query),
        };
    }
    async getLead(bakeryId, leadId) {
        return {
            message: 'Outreach lead fetched successfully',
            data: await this.outreachService.getLeadById(bakeryId, leadId),
        };
    }
    async createLead(bakeryId, actorName, dto) {
        return {
            message: 'Outreach lead created successfully',
            data: await this.outreachService.createLead(bakeryId, actorName, dto),
        };
    }
    async updateLead(bakeryId, leadId, dto) {
        return {
            message: 'Outreach lead updated successfully',
            data: await this.outreachService.updateLead(bakeryId, leadId, dto),
        };
    }
    async removeLead(bakeryId, leadId) {
        await this.outreachService.removeLead(bakeryId, leadId);
        return {
            message: 'Outreach lead deleted successfully',
            data: null,
        };
    }
    async createLeadActivity(bakeryId, actorUserId, actorName, leadId, dto) {
        return {
            message: 'Lead activity created successfully',
            data: await this.outreachService.createLeadActivity(bakeryId, leadId, actorUserId, actorName, dto),
        };
    }
    async createLeadProposal(bakeryId, leadId, dto) {
        return {
            message: 'Lead proposal created successfully',
            data: await this.outreachService.createLeadProposal(bakeryId, leadId, dto),
        };
    }
    async updateLeadProposal(bakeryId, leadId, proposalId, dto) {
        return {
            message: 'Lead proposal updated successfully',
            data: await this.outreachService.updateLeadProposal(bakeryId, leadId, proposalId, dto),
        };
    }
};
exports.OutreachController = OutreachController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get outreach dashboard metrics',
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Outreach dashboard metrics fetched successfully.',
    }),
    (0, common_1.Get)('dashboard'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "getDashboard", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List outreach leads',
    }),
    (0, common_1.Get)('leads'),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Outreach leads fetched successfully.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, list_leads_dto_1.ListLeadsDto]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "listLeads", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a lead by id',
    }),
    (0, common_1.Get)('leads/:id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Lead id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Outreach lead fetched successfully.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "getLead", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a lead',
    }),
    (0, swagger_1.ApiBody)({ type: create_lead_dto_1.CreateLeadDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Outreach lead created successfully.',
    }),
    (0, common_1.Post)('leads'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('name')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, create_lead_dto_1.CreateLeadDto]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "createLead", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update a lead',
    }),
    (0, swagger_1.ApiBody)({ type: update_lead_dto_1.UpdateLeadDto }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Outreach lead updated successfully.',
    }),
    (0, common_1.Patch)('leads/:id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_lead_dto_1.UpdateLeadDto]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "updateLead", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a lead',
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Outreach lead deleted successfully.',
    }),
    (0, common_1.Delete)('leads/:id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "removeLead", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a lead activity',
    }),
    (0, swagger_1.ApiBody)({ type: create_lead_activity_dto_1.CreateLeadActivityDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Lead activity created successfully.',
    }),
    (0, common_1.Post)('leads/:id/activities'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('name')),
    __param(3, (0, common_1.Param)('id')),
    __param(4, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, create_lead_activity_dto_1.CreateLeadActivityDto]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "createLeadActivity", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a lead proposal',
    }),
    (0, swagger_1.ApiBody)({ type: create_lead_proposal_dto_1.CreateLeadProposalDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Lead proposal created successfully.',
    }),
    (0, common_1.Post)('leads/:id/proposals'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, create_lead_proposal_dto_1.CreateLeadProposalDto]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "createLeadProposal", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update a lead proposal',
    }),
    (0, swagger_1.ApiBody)({ type: update_lead_proposal_dto_1.UpdateLeadProposalDto }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Lead proposal updated successfully.',
    }),
    (0, common_1.Patch)('leads/:leadId/proposals/:proposalId'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('leadId')),
    __param(2, (0, common_1.Param)('proposalId')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, update_lead_proposal_dto_1.UpdateLeadProposalDto]),
    __metadata("design:returntype", Promise)
], OutreachController.prototype, "updateLeadProposal", null);
exports.OutreachController = OutreachController = __decorate([
    (0, swagger_1.ApiTags)('Outreach'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('outreach'),
    __metadata("design:paramtypes", [outreach_service_1.OutreachService])
], OutreachController);
