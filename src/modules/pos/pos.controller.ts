import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateExternalMappingDto } from './dto/create-external-mapping.dto';
import { CreatePosConnectionDto } from './dto/create-pos-connection.dto';
import { CreateSyncJobDto } from './dto/create-sync-job.dto';
import { UpdatePosConnectionDto } from './dto/update-pos-connection.dto';
import { PosService } from './pos.service';

@ApiTags('POS')
@Controller('pos')
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN)
export class PosController {
  constructor(private readonly posService: PosService) {}

  @ApiOkResponse({ description: 'POS connections fetched successfully.' })
  @Get('connections')
  async listConnections(@CurrentBakery() bakeryId: string) {
    return {
      message: 'POS connections fetched successfully',
      data: await this.posService.listConnections(bakeryId),
    };
  }

  @ApiCreatedResponse({ description: 'POS connection created successfully.' })
  @Post('connections')
  async createConnection(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: CreatePosConnectionDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'POS connection created successfully',
      data: await this.posService.createConnection(
        bakeryId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOkResponse({ description: 'POS connection updated successfully.' })
  @Patch('connections/:id')
  async updateConnection(
    @CurrentBakery() bakeryId: string,
    @Param('id') connectionId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: UpdatePosConnectionDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'POS connection updated successfully',
      data: await this.posService.updateConnection(
        bakeryId,
        connectionId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiCreatedResponse({ description: 'External mapping created successfully.' })
  @Post('mappings')
  async createMapping(
    @CurrentBakery() bakeryId: string,
    @Body() dto: CreateExternalMappingDto,
  ) {
    return {
      message: 'External mapping created successfully',
      data: await this.posService.createMapping(bakeryId, dto),
    };
  }

  @ApiOkResponse({ description: 'External mappings fetched successfully.' })
  @Get('connections/:id/mappings')
  async listMappings(
    @CurrentBakery() bakeryId: string,
    @Param('id') connectionId: string,
  ) {
    return {
      message: 'External mappings fetched successfully',
      data: await this.posService.listMappings(bakeryId, connectionId),
    };
  }

  @ApiCreatedResponse({ description: 'Sync job created successfully.' })
  @Post('sync-jobs')
  async createSyncJob(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: CreateSyncJobDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Sync job created successfully',
      data: await this.posService.createSyncJob(
        bakeryId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }
}
