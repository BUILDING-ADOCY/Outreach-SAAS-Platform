import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IdentityClientService } from './identity-client.service';

@ApiTags('Identity Health')
@Controller('health/dependencies')
export class IdentityHealthController {
  constructor(private readonly identityClientService: IdentityClientService) {}

  @ApiOperation({ summary: 'Check bakestake-identity dependency health' })
  @ApiOkResponse({
    description: 'Identity dependency health returned successfully.',
  })
  @Get('identity')
  async getIdentityHealth() {
    return {
      message: 'Identity dependency health fetched successfully',
      data: await this.identityClientService.getHealth(),
    };
  }
}
