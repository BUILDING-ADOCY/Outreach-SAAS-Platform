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
exports.IdentityAdminService = void 0;
const common_1 = require("@nestjs/common");
const identity_contract_dto_1 = require("./dto/identity-contract.dto");
const business_audit_service_1 = require("./business-audit.service");
const identity_client_service_1 = require("./identity-client.service");
const identity_domain_sync_service_1 = require("./identity-domain-sync.service");
let IdentityAdminService = class IdentityAdminService {
    constructor(identityClientService, identityDomainSyncService, businessAuditService) {
        this.identityClientService = identityClientService;
        this.identityDomainSyncService = identityDomainSyncService;
        this.businessAuditService = businessAuditService;
    }
    async listMembers(bakeryId, identityOrganizationId, sessionToken, correlationId) {
        const members = await this.identityClientService.listMembers(identityOrganizationId, sessionToken, correlationId);
        await this.identityDomainSyncService.syncMembersSnapshot({
            bakeryId,
            identityOrganizationId,
            members,
        });
        return members;
    }
    async createInvite(params) {
        this.assertManageableRole(params.dto.role);
        const result = await this.identityClientService.createInvite({
            organizationId: params.identityOrganizationId,
            email: params.dto.email,
            role: params.dto.role,
        }, params.sessionToken, params.csrfToken, params.correlationId);
        this.businessAuditService.log({
            action: 'identity.invite.created',
            correlationId: params.correlationId,
            identityUserId: params.identityUserId,
            identityOrganizationId: params.identityOrganizationId,
            bakeryId: params.bakeryId,
            metadata: {
                email: params.dto.email,
                role: params.dto.role,
                invite: result,
            },
        });
        return result;
    }
    async acceptInvite(payload, correlationId) {
        const result = await this.identityClientService.acceptInvite(payload, correlationId);
        if (result.accepted &&
            result.organizationId &&
            result.userId &&
            result.role) {
            const bakery = await this.identityDomainSyncService.findBakeryByIdentityOrganizationId(result.organizationId);
            if (!bakery) {
                throw new common_1.NotFoundException('Bakery context not found for the accepted invite');
            }
            const identityUser = await this.identityClientService.getUser(result.userId, correlationId);
            await this.identityDomainSyncService.syncAcceptedInvite({
                bakeryId: bakery.id,
                identityOrganizationId: result.organizationId,
                identityUserId: result.userId,
                email: identityUser.email,
                role: result.role,
            });
        }
        return result;
    }
    async changeMemberRole(params) {
        this.assertManageableRole(params.dto.role);
        const result = await this.identityClientService.changeMemberRole(params.identityOrganizationId, params.memberId, params.dto.role, params.sessionToken, params.csrfToken, params.correlationId);
        this.businessAuditService.log({
            action: 'identity.member.role_changed',
            correlationId: params.correlationId,
            identityUserId: params.identityUserId,
            identityOrganizationId: params.identityOrganizationId,
            bakeryId: params.bakeryId,
            metadata: {
                memberId: params.memberId,
                role: params.dto.role,
                result,
            },
        });
        return result;
    }
    async listSessions(identityUserId, identityOrganizationId, bakeryId, sessionToken, csrfToken, correlationId) {
        const sessions = await this.identityClientService.listSessions(sessionToken, csrfToken, correlationId);
        this.businessAuditService.log({
            action: 'identity.security.sessions.listed',
            correlationId,
            identityUserId,
            identityOrganizationId,
            bakeryId,
            metadata: {
                count: sessions.length,
            },
        });
        return sessions;
    }
    async revokeSession(params) {
        const cookies = await this.identityClientService.revokeSession(params.sessionId, params.sessionToken, params.csrfToken, params.correlationId);
        this.businessAuditService.log({
            action: 'identity.security.session.revoked',
            correlationId: params.correlationId,
            identityUserId: params.identityUserId,
            identityOrganizationId: params.identityOrganizationId,
            bakeryId: params.bakeryId,
            metadata: {
                sessionId: params.sessionId,
            },
        });
        return cookies;
    }
    async listAuditLogs(identityUserId, identityOrganizationId, bakeryId, sessionToken, csrfToken, query, correlationId) {
        const organizationId = query.organizationId ?? identityOrganizationId;
        const logs = await this.identityClientService.listAuditLogs(sessionToken, csrfToken, {
            organizationId,
            take: query.take,
        }, correlationId);
        this.businessAuditService.log({
            action: 'identity.security.audit_logs.listed',
            correlationId,
            identityUserId,
            identityOrganizationId,
            bakeryId,
            metadata: {
                organizationId,
                take: query.take ?? 50,
                count: logs.length,
            },
        });
        return logs;
    }
    assertManageableRole(role) {
        if (role !== identity_contract_dto_1.IdentityRole.MERCHANT_ADMIN &&
            role !== identity_contract_dto_1.IdentityRole.MERCHANT_STAFF) {
            throw new common_1.ForbiddenException('Only merchant admin and staff roles are manageable');
        }
    }
};
exports.IdentityAdminService = IdentityAdminService;
exports.IdentityAdminService = IdentityAdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [identity_client_service_1.IdentityClientService,
        identity_domain_sync_service_1.IdentityDomainSyncService,
        business_audit_service_1.BusinessAuditService])
], IdentityAdminService);
