import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CORRELATION_ID_HEADER } from '../../common/constants/request.constants';
import {
  IdentityAuditLogResponse,
  IdentityInternalAuthorizationResponse,
  IdentityInternalUserResponse,
  IdentityInviteAcceptanceResponse,
  IdentityMemberResponse,
  IdentityOrganizationResponse,
  IdentityPublishEligibilityResponse,
  IdentitySessionRecordResponse,
  IdentitySessionValidationResponse,
  SyncOrganizationDomainStateRequest,
  VerificationPurpose,
} from './dto/identity-contract.dto';
import { IdentityHttpService } from './identity-http.service';

const INTERNAL_SERVICE_KEY_HEADER = 'x-internal-service-key';
const INTERNAL_SERVICE_NAME_HEADER = 'x-internal-service-name';
const SESSION_TOKEN_HEADER = 'x-session-token';

@Injectable()
export class IdentityClientService {
  constructor(
    private readonly identityHttpService: IdentityHttpService,
    private readonly configService: ConfigService,
  ) {}

  async validateSession(
    sessionToken: string,
    correlationId?: string,
  ): Promise<IdentitySessionValidationResponse> {
    const response =
      await this.identityHttpService.request<IdentitySessionValidationResponse>(
        {
          path: '/auth/session/validate',
          headers: this.buildInternalHeaders(correlationId, {
            [SESSION_TOKEN_HEADER]: sessionToken,
          }),
          retryable: true,
        },
      );

    return response.data;
  }

  async getOrganization(
    organizationId: string,
    correlationId?: string,
  ): Promise<IdentityOrganizationResponse> {
    const response =
      await this.identityHttpService.request<IdentityOrganizationResponse>({
        path: `/internal/organizations/${organizationId}`,
        headers: this.buildInternalHeaders(correlationId),
        retryable: true,
      });

    return response.data;
  }

  async getUser(userId: string, correlationId?: string) {
    const response =
      await this.identityHttpService.request<IdentityInternalUserResponse>({
        path: `/internal/users/${userId}`,
        headers: this.buildInternalHeaders(correlationId),
        retryable: true,
      });

    return response.data;
  }

  async getPublishEligibility(
    organizationId: string,
    correlationId?: string,
  ): Promise<IdentityPublishEligibilityResponse> {
    const response =
      await this.identityHttpService.request<IdentityPublishEligibilityResponse>(
        {
          path: `/stores/publish-eligibility/${organizationId}`,
          headers: this.buildInternalHeaders(correlationId),
          retryable: true,
        },
      );

    return response.data;
  }

  async syncOrganizationDomainState(
    organizationId: string,
    payload: SyncOrganizationDomainStateRequest,
    correlationId?: string,
  ) {
    return this.identityHttpService.request({
      path: `/internal/organizations/${organizationId}/domain-state`,
      method: 'PATCH',
      headers: this.buildInternalHeaders(correlationId),
      body: payload,
      retryable: true,
    });
  }

  async checkStepUp(
    userId: string,
    purpose: VerificationPurpose,
    correlationId?: string,
  ) {
    const response = await this.identityHttpService.request<{
      satisfied: boolean;
    }>({
      path: '/internal/check-step-up',
      method: 'POST',
      headers: this.buildInternalHeaders(correlationId),
      body: { userId, purpose },
      retryable: true,
    });

    return response.data;
  }

  async checkPermission(
    payload: {
      userId: string;
      organizationId: string;
      allowedRoles?: string[];
    },
    correlationId?: string,
  ): Promise<IdentityInternalAuthorizationResponse> {
    const response =
      await this.identityHttpService.request<IdentityInternalAuthorizationResponse>(
        {
          path: '/internal/check-permission',
          method: 'POST',
          headers: this.buildInternalHeaders(correlationId),
          body: payload,
          retryable: true,
        },
      );

    return response.data;
  }

  async listMembers(
    organizationId: string,
    sessionToken: string,
    correlationId?: string,
  ): Promise<IdentityMemberResponse[]> {
    const response = await this.identityHttpService.request<
      IdentityMemberResponse[]
    >({
      path: `/organizations/${organizationId}/members`,
      headers: {
        ...(correlationId ? { [CORRELATION_ID_HEADER]: correlationId } : {}),
        Cookie: `${this.configService.get<string>('identity.sessionCookieName')}=${sessionToken}`,
      },
    });

    return response.data;
  }

  async createInvite(
    payload: {
      organizationId: string;
      email: string;
      role: string;
    },
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    const response = await this.identityHttpService.request({
      path: '/invites',
      method: 'POST',
      headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
      body: payload,
    });

    return response.data;
  }

  async acceptInvite(
    payload: Record<string, unknown>,
    correlationId?: string,
  ): Promise<IdentityInviteAcceptanceResponse> {
    const response =
      await this.identityHttpService.request<IdentityInviteAcceptanceResponse>({
        path: '/invites/accept',
        method: 'POST',
        body: payload,
        headers: correlationId
          ? { [CORRELATION_ID_HEADER]: correlationId }
          : undefined,
      });

    return response.data;
  }

  async changeMemberRole(
    organizationId: string,
    memberId: string,
    role: string,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    const response = await this.identityHttpService.request({
      path: `/organizations/${organizationId}/members/${memberId}/role`,
      method: 'PATCH',
      headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
      body: { role },
    });

    return response.data;
  }

  async startStepUp(
    payload: Record<string, unknown>,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    const response = await this.identityHttpService.request({
      path: '/auth/step-up/start',
      method: 'POST',
      headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
      body: payload,
    });

    return response.data;
  }

  async verifyStepUp(
    payload: Record<string, unknown>,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    const response = await this.identityHttpService.request({
      path: '/auth/step-up/verify',
      method: 'POST',
      headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
      body: payload,
    });

    return response.data;
  }

  async proxyPublicAuthRequest<T>(
    path: string,
    payload: Record<string, unknown>,
    correlationId?: string,
    sessionToken?: string,
    csrfToken?: string,
  ): Promise<{ data: T; cookies: string[] }> {
    const response = await this.identityHttpService.request<T>({
      path,
      method: 'POST',
      headers:
        sessionToken || csrfToken
          ? this.buildSessionHeaders(sessionToken, csrfToken, correlationId)
          : correlationId
            ? { [CORRELATION_ID_HEADER]: correlationId }
            : undefined,
      body: payload,
    });

    return response;
  }

  async proxySessionRequest<T>(
    path: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    sessionToken: string,
    csrfToken?: string,
    correlationId?: string,
  ): Promise<{ data: T; cookies: string[] }> {
    const response = await this.identityHttpService.request<T>({
      path,
      method,
      headers: this.buildSessionHeaders(sessionToken, csrfToken, correlationId),
    });

    return response;
  }

  async listSessions(
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ): Promise<IdentitySessionRecordResponse[]> {
    const response = await this.proxySessionRequest<
      IdentitySessionRecordResponse[]
    >('/security/sessions', 'GET', sessionToken, csrfToken, correlationId);

    return response.data;
  }

  async revokeSession(
    sessionId: string,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ): Promise<string[]> {
    const response = await this.proxySessionRequest<null>(
      `/security/sessions/${sessionId}`,
      'DELETE',
      sessionToken,
      csrfToken,
      correlationId,
    );

    return response.cookies;
  }

  async listAuditLogs(
    sessionToken: string,
    csrfToken: string | undefined,
    query: {
      organizationId?: string;
      take?: number;
    },
    correlationId?: string,
  ): Promise<IdentityAuditLogResponse[]> {
    const searchParams = new URLSearchParams();

    if (query.organizationId) {
      searchParams.set('organizationId', query.organizationId);
    }

    if (query.take !== undefined) {
      searchParams.set('take', String(query.take));
    }

    const suffix = searchParams.size > 0 ? `?${searchParams.toString()}` : '';
    const response = await this.proxySessionRequest<IdentityAuditLogResponse[]>(
      `/security/audit-logs${suffix}`,
      'GET',
      sessionToken,
      csrfToken,
      correlationId,
    );

    return response.data;
  }

  async getHealth(correlationId?: string): Promise<{ status: string }> {
    const response = await this.identityHttpService.request<{ status: string }>(
      {
        path: '/health',
        headers: correlationId
          ? { [CORRELATION_ID_HEADER]: correlationId }
          : undefined,
        retryable: true,
      },
    );

    return response.data;
  }

  private buildInternalHeaders(
    correlationId?: string,
    extraHeaders?: Record<string, string>,
  ): Record<string, string> {
    return {
      [INTERNAL_SERVICE_KEY_HEADER]: this.configService.get<string>(
        'identity.internalApiKey',
        '',
      ),
      [INTERNAL_SERVICE_NAME_HEADER]: this.configService.get<string>(
        'identity.internalServiceName',
        'bakestake-backend',
      ),
      ...(correlationId ? { [CORRELATION_ID_HEADER]: correlationId } : {}),
      ...extraHeaders,
    };
  }

  private buildSessionHeaders(
    sessionToken?: string,
    csrfToken?: string,
    correlationId?: string,
  ): Record<string, string> {
    if (!sessionToken) {
      throw new UnauthorizedException('Session token is required');
    }

    return {
      ...(correlationId ? { [CORRELATION_ID_HEADER]: correlationId } : {}),
      Cookie: `${this.configService.get<string>('identity.sessionCookieName')}=${sessionToken}; ${this.configService.get<string>('identity.csrfCookieName', 'bk_csrf')}=${csrfToken ?? ''}`,
      ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
    };
  }
}
