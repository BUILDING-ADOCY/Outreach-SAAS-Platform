import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireStepUp } from '../../common/decorators/step-up.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { StepUpGuard } from '../../common/guards/step-up.guard';
import { AuthenticatedRequest } from '../../common/interfaces/authenticated-request.interface';
import { HttpResponseLike } from '../../common/interfaces/http-transport.interface';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateIdentityInviteDto } from './dto/create-identity-invite.dto';
import { QueryIdentityAuditLogsDto } from './dto/query-identity-audit-logs.dto';
import { VerificationPurpose } from './dto/identity-contract.dto';
import { UpdateIdentityMemberRoleDto } from './dto/update-identity-member-role.dto';
import { IdentityAdminService } from './identity-admin.service';
import { extractIdentityTokens } from './identity-request.util';

@ApiTags('Identity')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN)
@Controller('identity')
export class IdentityAdminController {
  constructor(
    private readonly identityAdminService: IdentityAdminService,
    private readonly configService: ConfigService,
  ) {}

  @ApiOperation({ summary: 'List identity members for the current bakery' })
  @ApiOkResponse({ description: 'Bakery members fetched successfully.' })
  @Get('members')
  async listMembers(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityOrganizationId') identityOrganizationId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const { sessionToken } = extractIdentityTokens(
      request,
      this.configService.get<string>(
        'identity.sessionCookieName',
        'bk_session',
      ),
    );

    return {
      message: 'Bakery members fetched successfully',
      data: await this.identityAdminService.listMembers(
        bakeryId,
        identityOrganizationId,
        sessionToken,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({ summary: 'Create an identity invite for bakery staff' })
  @ApiBody({ type: CreateIdentityInviteDto })
  @ApiCreatedResponse({ description: 'Staff invite created successfully.' })
  @Post('invites')
  async createInvite(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @CurrentUser('identityOrganizationId') identityOrganizationId: string,
    @Body() dto: CreateIdentityInviteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { sessionToken, csrfToken } = extractIdentityTokens(
      request,
      this.configService.get<string>(
        'identity.sessionCookieName',
        'bk_session',
      ),
    );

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

  @UseGuards(StepUpGuard)
  @RequireStepUp(VerificationPurpose.INVITE_ADMIN_STAFF)
  @ApiOperation({
    summary: 'Change a bakery member role through identity service',
  })
  @ApiParam({
    name: 'memberId',
    description: 'Identity organization member id',
  })
  @ApiBody({ type: UpdateIdentityMemberRoleDto })
  @ApiOkResponse({ description: 'Member role updated successfully.' })
  @Patch('members/:memberId/role')
  async changeMemberRole(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @CurrentUser('identityOrganizationId') identityOrganizationId: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateIdentityMemberRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { sessionToken, csrfToken } = extractIdentityTokens(
      request,
      this.configService.get<string>(
        'identity.sessionCookieName',
        'bk_session',
      ),
    );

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

  @ApiOperation({
    summary: 'List active security sessions for the current identity',
  })
  @ApiOkResponse({ description: 'Security sessions fetched successfully.' })
  @Get('security/sessions')
  async listSessions(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @CurrentUser('identityOrganizationId') identityOrganizationId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const { sessionToken, csrfToken } = extractIdentityTokens(
      request,
      this.configService.get<string>(
        'identity.sessionCookieName',
        'bk_session',
      ),
    );

    return {
      message: 'Security sessions fetched successfully',
      data: await this.identityAdminService.listSessions(
        identityUserId,
        identityOrganizationId,
        bakeryId,
        sessionToken,
        csrfToken,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Revoke a security session through identity service',
  })
  @ApiParam({ name: 'sessionId', description: 'Identity session id' })
  @ApiOkResponse({ description: 'Security session revoked successfully.' })
  @Delete('security/sessions/:sessionId')
  async revokeSession(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @CurrentUser('identityOrganizationId') identityOrganizationId: string,
    @Param('sessionId') sessionId: string,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: HttpResponseLike,
  ) {
    const { sessionToken, csrfToken } = extractIdentityTokens(
      request,
      this.configService.get<string>(
        'identity.sessionCookieName',
        'bk_session',
      ),
    );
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

  @ApiOperation({ summary: 'List security audit logs from identity service' })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    type: String,
    description: 'Identity organization id to filter logs.',
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Maximum number of audit logs to return.',
  })
  @ApiOkResponse({ description: 'Security audit logs fetched successfully.' })
  @Get('security/audit-logs')
  async listAuditLogs(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @CurrentUser('identityOrganizationId') identityOrganizationId: string,
    @Query() query: QueryIdentityAuditLogsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { sessionToken, csrfToken } = extractIdentityTokens(
      request,
      this.configService.get<string>(
        'identity.sessionCookieName',
        'bk_session',
      ),
    );

    return {
      message: 'Security audit logs fetched successfully',
      data: await this.identityAdminService.listAuditLogs(
        identityUserId,
        identityOrganizationId,
        bakeryId,
        sessionToken,
        csrfToken,
        query,
        request.correlationId,
      ),
    };
  }
}
