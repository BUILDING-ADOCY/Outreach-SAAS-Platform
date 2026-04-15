import { Body, Controller, Post, Req } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedRequest } from '../../common/interfaces/authenticated-request.interface';
import { AcceptIdentityInviteDto } from './dto/accept-identity-invite.dto';
import { IdentityAdminService } from './identity-admin.service';

@ApiTags('Identity')
@Controller('identity')
export class IdentityPublicController {
  constructor(private readonly identityAdminService: IdentityAdminService) {}

  @ApiOperation({ summary: 'Accept an identity invite' })
  @ApiBody({ type: AcceptIdentityInviteDto })
  @ApiOkResponse({ description: 'Staff invite accepted successfully.' })
  @Post('invites/accept')
  async acceptInvite(
    @Body() dto: AcceptIdentityInviteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return {
      message: 'Staff invite accepted successfully',
      data: await this.identityAdminService.acceptInvite(
        dto as unknown as Record<string, unknown>,
        request.correlationId,
      ),
    };
  }
}
