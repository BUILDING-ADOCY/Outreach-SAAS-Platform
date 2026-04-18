import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Express } from 'express';
import { memoryStorage } from 'multer';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { CommitInventoryUploadDto } from './dto/commit-inventory-upload.dto';
import { QueryInventoryUploadsDto } from './dto/query-inventory-uploads.dto';
import { QueryUploadPreviewDto } from './dto/query-upload-preview.dto';
import { UploadInventoryFileDto } from './dto/upload-inventory-file.dto';
import { InventoryIntelligenceService } from './services/inventory-intelligence.service';

@ApiTags('Inventory Intelligence')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('inventory')
export class InventoryIntelligenceController {
  constructor(
    private readonly inventoryIntelligenceService: InventoryIntelligenceService,
  ) {}

  @ApiOperation({
    summary: 'Upload an inventory file for staged parsing and validation',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadInventoryFileDto })
  @ApiCreatedResponse({
    description: 'Inventory upload accepted and queued for parsing.',
  })
  @Post('uploads')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
    }),
  )
  async createUpload(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') uploadedBy: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadInventoryFileDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Inventory upload accepted',
      data: await this.inventoryIntelligenceService.createUpload(
        bakeryId,
        uploadedBy,
        file,
        dto,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'List recent inventory uploads',
  })
  @ApiQuery({
    name: 'status',
    required: false,
  })
  @ApiOkResponse({ description: 'Inventory uploads fetched successfully.' })
  @Get('uploads')
  async listUploads(
    @CurrentBakery() bakeryId: string,
    @Query() query: QueryInventoryUploadsDto,
  ) {
    return {
      message: 'Inventory uploads fetched successfully',
      data: await this.inventoryIntelligenceService.listUploads(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get preview rows, validation errors, mappings, and staged transactions for an upload',
  })
  @ApiParam({
    name: 'uploadId',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Inventory upload preview fetched successfully.' })
  @Get('uploads/:uploadId')
  async getUploadPreview(
    @CurrentBakery() bakeryId: string,
    @Param('uploadId') uploadId: string,
    @Query() query: QueryUploadPreviewDto,
  ) {
    return {
      message: 'Inventory upload preview fetched successfully',
      data: await this.inventoryIntelligenceService.getUploadPreview(
        bakeryId,
        uploadId,
        query.rowsLimit,
      ),
    };
  }

  @ApiOperation({
    summary: 'Commit a validated inventory upload into stock balances, movements, and notifications',
  })
  @ApiParam({
    name: 'uploadId',
    format: 'uuid',
  })
  @ApiBody({ type: CommitInventoryUploadDto })
  @ApiOkResponse({ description: 'Inventory upload committed successfully.' })
  @Post('uploads/:uploadId/commit')
  async commitUpload(
    @CurrentBakery() bakeryId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('uploadId') uploadId: string,
    @Body() dto: CommitInventoryUploadDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Inventory upload committed successfully',
      data: await this.inventoryIntelligenceService.commitUpload(
        bakeryId,
        uploadId,
        user.id,
        user.roles?.length ? user.roles : user.role ? [user.role] : [],
        dto,
        request.correlationId,
      ),
    };
  }
}
