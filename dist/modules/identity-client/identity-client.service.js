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
exports.IdentityClientService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const request_constants_1 = require("../../common/constants/request.constants");
const identity_http_service_1 = require("./identity-http.service");
const INTERNAL_SERVICE_KEY_HEADER = 'x-internal-service-key';
const INTERNAL_SERVICE_NAME_HEADER = 'x-internal-service-name';
const SESSION_TOKEN_HEADER = 'x-session-token';
let IdentityClientService = class IdentityClientService {
    constructor(identityHttpService, configService) {
        this.identityHttpService = identityHttpService;
        this.configService = configService;
    }
    async validateSession(sessionToken, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/auth/session/validate',
            headers: this.buildInternalHeaders(correlationId, {
                [SESSION_TOKEN_HEADER]: sessionToken,
            }),
            retryable: true,
        });
        return response.data;
    }
    async getOrganization(organizationId, correlationId) {
        const response = await this.identityHttpService.request({
            path: `/internal/organizations/${organizationId}`,
            headers: this.buildInternalHeaders(correlationId),
            retryable: true,
        });
        return response.data;
    }
    async getUser(userId, correlationId) {
        const response = await this.identityHttpService.request({
            path: `/internal/users/${userId}`,
            headers: this.buildInternalHeaders(correlationId),
            retryable: true,
        });
        return response.data;
    }
    async getPublishEligibility(organizationId, correlationId) {
        const response = await this.identityHttpService.request({
            path: `/stores/publish-eligibility/${organizationId}`,
            headers: this.buildInternalHeaders(correlationId),
            retryable: true,
        });
        return response.data;
    }
    async syncOrganizationDomainState(organizationId, payload, correlationId) {
        return this.identityHttpService.request({
            path: `/internal/organizations/${organizationId}/domain-state`,
            method: 'PATCH',
            headers: this.buildInternalHeaders(correlationId),
            body: payload,
            retryable: true,
        });
    }
    async checkStepUp(userId, purpose, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/internal/check-step-up',
            method: 'POST',
            headers: this.buildInternalHeaders(correlationId),
            body: { userId, purpose },
            retryable: true,
        });
        return response.data;
    }
    async checkPermission(payload, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/internal/check-permission',
            method: 'POST',
            headers: this.buildInternalHeaders(correlationId),
            body: payload,
            retryable: true,
        });
        return response.data;
    }
    async listMembers(organizationId, sessionToken, correlationId) {
        const response = await this.identityHttpService.request({
            path: `/organizations/${organizationId}/members`,
            headers: {
                ...(correlationId ? { [request_constants_1.CORRELATION_ID_HEADER]: correlationId } : {}),
                Cookie: `${this.configService.get('identity.sessionCookieName')}=${sessionToken}`,
            },
        });
        return response.data;
    }
    async createInvite(payload, sessionToken, csrfToken, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/invites',
            method: 'POST',
            headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
            body: payload,
        });
        return response.data;
    }
    async acceptInvite(payload, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/invites/accept',
            method: 'POST',
            body: payload,
            headers: correlationId
                ? { [request_constants_1.CORRELATION_ID_HEADER]: correlationId }
                : undefined,
        });
        return response.data;
    }
    async changeMemberRole(organizationId, memberId, role, sessionToken, csrfToken, correlationId) {
        const response = await this.identityHttpService.request({
            path: `/organizations/${organizationId}/members/${memberId}/role`,
            method: 'PATCH',
            headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
            body: { role },
        });
        return response.data;
    }
    async startStepUp(payload, sessionToken, csrfToken, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/auth/step-up/start',
            method: 'POST',
            headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
            body: payload,
        });
        return response.data;
    }
    async verifyStepUp(payload, sessionToken, csrfToken, correlationId) {
        const response = await this.identityHttpService.request({
            path: '/auth/step-up/verify',
            method: 'POST',
            headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
            body: payload,
        });
        return response.data;
    }
    async proxyPublicAuthRequest(path, payload, correlationId, sessionToken, csrfToken) {
        const response = await this.identityHttpService.request({
            path,
            method: 'POST',
            headers: sessionToken || csrfToken
                ? this.buildSessionHeaders(sessionToken, csrfToken, correlationId)
                : correlationId
                    ? { [request_constants_1.CORRELATION_ID_HEADER]: correlationId }
                    : undefined,
            body: payload,
        });
        return response;
    }
    async proxySessionRequest(path, method, sessionToken, csrfToken, correlationId) {
        const response = await this.identityHttpService.request({
            path,
            method,
            headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
        });
        return response;
    }
    async listSessions(sessionToken, csrfToken, correlationId) {
        const response = await this.proxySessionRequest('/security/sessions', 'GET', sessionToken, csrfToken, correlationId);
        return response.data;
    }
    async revokeSession(sessionId, sessionToken, csrfToken, correlationId) {
        const response = await this.proxySessionRequest(`/security/sessions/${sessionId}`, 'DELETE', sessionToken, csrfToken, correlationId);
        return response.cookies;
    }
    async listAuditLogs(sessionToken, csrfToken, query, correlationId) {
        const searchParams = new URLSearchParams();
        if (query.organizationId) {
            searchParams.set('organizationId', query.organizationId);
        }
        if (query.take !== undefined) {
            searchParams.set('take', String(query.take));
        }
        const suffix = searchParams.size > 0 ? `?${searchParams.toString()}` : '';
        const response = await this.proxySessionRequest(`/security/audit-logs${suffix}`, 'GET', sessionToken, csrfToken, correlationId);
        return response.data;
    }
    async getHealth(correlationId) {
        const response = await this.identityHttpService.request({
            path: '/health',
            headers: correlationId
                ? { [request_constants_1.CORRELATION_ID_HEADER]: correlationId }
                : undefined,
            retryable: true,
        });
        return response.data;
    }
    buildInternalHeaders(correlationId, extraHeaders) {
        return {
            [INTERNAL_SERVICE_KEY_HEADER]: this.configService.get('identity.internalApiKey', ''),
            [INTERNAL_SERVICE_NAME_HEADER]: this.configService.get('identity.internalServiceName', 'bakestake-backend'),
            ...(correlationId ? { [request_constants_1.CORRELATION_ID_HEADER]: correlationId } : {}),
            ...extraHeaders,
        };
    }
    buildSessionHeaders(sessionToken, csrfToken, correlationId) {
        if (!sessionToken) {
            throw new common_1.UnauthorizedException('Session token is required');
        }
        return {
            ...(correlationId ? { [request_constants_1.CORRELATION_ID_HEADER]: correlationId } : {}),
            Cookie: `${this.configService.get('identity.sessionCookieName')}=${sessionToken}; ${this.configService.get('identity.csrfCookieName', 'bk_csrf')}=${csrfToken ?? ''}`,
            ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        };
    }
};
exports.IdentityClientService = IdentityClientService;
exports.IdentityClientService = IdentityClientService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [identity_http_service_1.IdentityHttpService,
        config_1.ConfigService])
], IdentityClientService);
