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
exports.IdentityAdminController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const step_up_decorator_1 = require("../../common/decorators/step-up.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const step_up_guard_1 = require("../../common/guards/step-up.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const create_identity_invite_dto_1 = require("./dto/create-identity-invite.dto");
const query_identity_audit_logs_dto_1 = require("./dto/query-identity-audit-logs.dto");
const identity_contract_dto_1 = require("./dto/identity-contract.dto");
const update_identity_member_role_dto_1 = require("./dto/update-identity-member-role.dto");
const identity_admin_service_1 = require("./identity-admin.service");
const identity_request_util_1 = require("./identity-request.util");
let IdentityAdminController = class IdentityAdminController {
    constructor(identityAdminService, configService) {
        this.identityAdminService = identityAdminService;
        this.configService = configService;
    }
    async listMembers(bakeryId, identityOrganizationId, request) {
        const { sessionToken } = (0, identity_request_util_1.extractIdentityTokens)(request, this.configService.get('identity.sessionCookieName', 'bk_session'));
        return {
            message: 'Bakery members fetched successfully',
            data: await this.identityAdminService.listMembers(bakeryId, identityOrganizationId, sessionToken, request.correlationId),
        };
    }
    async createInvite(bakeryId, identityUserId, identityOrganizationId, dto, request) {
        const { sessionToken, csrfToken } = (0, identity_request_util_1.extractIdentityTokens)(request, this.configService.get('identity.sessionCookieName', 'bk_session'));
        return {
            message: 'Staff invite created successfully',
            data: await this.identityAdminService.createInvite({
                bakeryId,
                identityUserId,
                identityOrganizationId,
                sessionToken,
                csrfToken,
                correlationId: request.correlationId,
                dto,
            }),
        };
    }
    async changeMemberRole(bakeryId, identityUserId, identityOrganizationId, memberId, dto, request) {
        const { sessionToken, csrfToken } = (0, identity_request_util_1.extractIdentityTokens)(request, this.configService.get('identity.sessionCookieName', 'bk_session'));
        return {
            message: 'Member role updated successfully',
            data: await this.identityAdminService.changeMemberRole({
                bakeryId,
                identityUserId,
                identityOrganizationId,
                memberId,
                sessionToken,
                csrfToken,
                correlationId: request.correlationId,
                dto,
            }),
        };
    }
    async listSessions(bakeryId, identityUserId, identityOrganizationId, request) {
        const { sessionToken, csrfToken } = (0, identity_request_util_1.extractIdentityTokens)(request, this.configService.get('identity.sessionCookieName', 'bk_session'));
        return {
            message: 'Security sessions fetched successfully',
            data: await this.identityAdminService.listSessions(identityUserId, identityOrganizationId, bakeryId, sessionToken, csrfToken, request.correlationId),
        };
    }
    async revokeSession(bakeryId, identityUserId, identityOrganizationId, sessionId, request, response) {
        const { sessionToken, csrfToken } = (0, identity_request_util_1.extractIdentityTokens)(request, this.configService.get('identity.sessionCookieName', 'bk_session'));
        const cookies = await this.identityAdminService.revokeSession({
            bakeryId,
            identityUserId,
            identityOrganizationId,
            sessionId,
            sessionToken,
            csrfToken,
            correlationId: request.correlationId,
        });
        if (cookies.length > 0) {
            response.append('set-cookie', cookies);
        }
        return {
            message: 'Security session revoked successfully',
            data: null,
        };
    }
    async listAuditLogs(bakeryId, identityUserId, identityOrganizationId, query, request) {
        const { sessionToken, csrfToken } = (0, identity_request_util_1.extractIdentityTokens)(request, this.configService.get('identity.sessionCookieName', 'bk_session'));
        return {
            message: 'Security audit logs fetched successfully',
            data: await this.identityAdminService.listAuditLogs(identityUserId, identityOrganizationId, bakeryId, sessionToken, csrfToken, query, request.correlationId),
        };
    }
};
exports.IdentityAdminController = IdentityAdminController;
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'List identity members for the current bakery' }),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery members fetched successfully.' }),
    (0, common_1.Get)('members'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityOrganizationId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], IdentityAdminController.prototype, "listMembers", null);
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'Create an identity invite for bakery staff' }),
    (0, swagger_1.ApiBody)({ type: create_identity_invite_dto_1.CreateIdentityInviteDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Staff invite created successfully.' }),
    (0, common_1.Post)('invites'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityOrganizationId')),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, create_identity_invite_dto_1.CreateIdentityInviteDto, Object]),
    __metadata("design:returntype", Promise)
], IdentityAdminController.prototype, "createInvite", null);
__decorate([
    (0, common_1.UseGuards)(step_up_guard_1.StepUpGuard),
    (0, step_up_decorator_1.RequireStepUp)(identity_contract_dto_1.VerificationPurpose.INVITE_ADMIN_STAFF),
    (0, swagger_1.ApiOperation)({
        summary: 'Change a bakery member role through identity service',
    }),
    (0, swagger_1.ApiParam)({
        name: 'memberId',
        description: 'Identity organization member id',
    }),
    (0, swagger_1.ApiBody)({ type: update_identity_member_role_dto_1.UpdateIdentityMemberRoleDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Member role updated successfully.' }),
    (0, common_1.Patch)('members/:memberId/role'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityOrganizationId')),
    __param(3, (0, common_1.Param)('memberId')),
    __param(4, (0, common_1.Body)()),
    __param(5, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, update_identity_member_role_dto_1.UpdateIdentityMemberRoleDto, Object]),
    __metadata("design:returntype", Promise)
], IdentityAdminController.prototype, "changeMemberRole", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List active security sessions for the current identity',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Security sessions fetched successfully.' }),
    (0, common_1.Get)('security/sessions'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityOrganizationId')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], IdentityAdminController.prototype, "listSessions", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Revoke a security session through identity service',
    }),
    (0, swagger_1.ApiParam)({ name: 'sessionId', description: 'Identity session id' }),
    (0, swagger_1.ApiOkResponse)({ description: 'Security session revoked successfully.' }),
    (0, common_1.Delete)('security/sessions/:sessionId'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityOrganizationId')),
    __param(3, (0, common_1.Param)('sessionId')),
    __param(4, (0, common_1.Req)()),
    __param(5, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], IdentityAdminController.prototype, "revokeSession", null);
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'List security audit logs from identity service' }),
    (0, swagger_1.ApiQuery)({
        name: 'organizationId',
        required: false,
        type: String,
        description: 'Identity organization id to filter logs.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'take',
        required: false,
        type: Number,
        description: 'Maximum number of audit logs to return.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Security audit logs fetched successfully.' }),
    (0, common_1.Get)('security/audit-logs'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityOrganizationId')),
    __param(3, (0, common_1.Query)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, query_identity_audit_logs_dto_1.QueryIdentityAuditLogsDto, Object]),
    __metadata("design:returntype", Promise)
], IdentityAdminController.prototype, "listAuditLogs", null);
exports.IdentityAdminController = IdentityAdminController = __decorate([
    (0, swagger_1.ApiTags)('Identity'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, common_1.Controller)('identity'),
    __metadata("design:paramtypes", [identity_admin_service_1.IdentityAdminService,
        config_1.ConfigService])
], IdentityAdminController);
