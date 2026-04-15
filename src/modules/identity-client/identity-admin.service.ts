import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IdentityRole } from './dto/identity-contract.dto';
import { CreateIdentityInviteDto } from './dto/create-identity-invite.dto';
import { QueryIdentityAuditLogsDto } from './dto/query-identity-audit-logs.dto';
import { UpdateIdentityMemberRoleDto } from './dto/update-identity-member-role.dto';
import { BusinessAuditService } from './business-audit.service';
import { IdentityClientService } from './identity-client.service';
import { IdentityDomainSyncService } from './identity-domain-sync.service';

@Injectable()
export class IdentityAdminService {
  constructor(
    private readonly identityClientService: IdentityClientService,
    private readonly identityDomainSyncService: IdentityDomainSyncService,
    private readonly businessAuditService: BusinessAuditService,
  ) {}

  async listMembers(
    bakeryId: string,
    identityOrganizationId: string,
    sessionToken: string,
    correlationId?: string,
  ) {
    const members = await this.identityClientService.listMembers(
      identityOrganizationId,
      sessionToken,
      correlationId,
    );

    await this.identityDomainSyncService.syncMembersSnapshot({
      bakeryId,
      identityOrganizationId,
      members,
    });

    return members;
  }

  async createInvite(params: {
    bakeryId: string;
    identityUserId: string;
    identityOrganizationId: string;
    sessionToken: string;
    csrfToken?: string;
    correlationId?: string;
    dto: CreateIdentityInviteDto;
  }) {
    this.assertManageableRole(params.dto.role);

    const result = await this.identityClientService.createInvite(
      {
        organizationId: params.identityOrganizationId,
        email: params.dto.email,
        role: params.dto.role,
      },
      params.sessionToken,
      params.csrfToken,
      params.correlationId,
    );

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

  async acceptInvite(payload: Record<string, unknown>, correlationId?: string) {
    const result = await this.identityClientService.acceptInvite(
      payload,
      correlationId,
    );

    if (
      result.accepted &&
      result.organizationId &&
      result.userId &&
      result.role
    ) {
      const bakery =
        await this.identityDomainSyncService.findBakeryByIdentityOrganizationId(
          result.organizationId,
        );

      if (!bakery) {
        throw new NotFoundException(
          'Bakery context not found for the accepted invite',
        );
      }

      const identityUser = await this.identityClientService.getUser(
        result.userId,
        correlationId,
      );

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

  async changeMemberRole(params: {
    bakeryId: string;
    identityUserId: string;
    identityOrganizationId: string;
    memberId: string;
    sessionToken: string;
    csrfToken?: string;
    correlationId?: string;
    dto: UpdateIdentityMemberRoleDto;
  }) {
    this.assertManageableRole(params.dto.role);

    const result = await this.identityClientService.changeMemberRole(
      params.identityOrganizationId,
      params.memberId,
      params.dto.role,
      params.sessionToken,
      params.csrfToken,
      params.correlationId,
    );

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

  async listSessions(
    identityUserId: string,
    identityOrganizationId: string,
    bakeryId: string,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    const sessions = await this.identityClientService.listSessions(
      sessionToken,
      csrfToken,
      correlationId,
    );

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

  async revokeSession(params: {
    bakeryId: string;
    identityUserId: string;
    identityOrganizationId: string;
    sessionId: string;
    sessionToken: string;
    csrfToken?: string;
    correlationId?: string;
  }) {
    const cookies = await this.identityClientService.revokeSession(
      params.sessionId,
      params.sessionToken,
      params.csrfToken,
      params.correlationId,
    );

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

  async listAuditLogs(
    identityUserId: string,
    identityOrganizationId: string,
    bakeryId: string,
    sessionToken: string,
    csrfToken: string | undefined,
    query: QueryIdentityAuditLogsDto,
    correlationId?: string,
  ) {
    const organizationId = query.organizationId ?? identityOrganizationId;
    const logs = await this.identityClientService.listAuditLogs(
      sessionToken,
      csrfToken,
      {
        organizationId,
        take: query.take,
      },
      correlationId,
    );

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

  private assertManageableRole(role: IdentityRole): void {
    if (
      role !== IdentityRole.MERCHANT_ADMIN &&
      role !== IdentityRole.MERCHANT_STAFF
    ) {
      throw new ForbiddenException(
        'Only merchant admin and staff roles are manageable',
      );
    }
  }
}
