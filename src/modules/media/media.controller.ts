import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { CreateMediaDto } from './dto/create-media.dto';
import { QueryMediaDto } from './dto/query-media.dto';
import { UploadMediaDto } from './dto/upload-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { MediaService } from './media.service';

@ApiTags('Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @ApiOperation({
    summary: 'Upload a media asset file',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadMediaDto })
  @ApiCreatedResponse({ description: 'Media asset uploaded successfully.' })
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
    }),
  )
  async uploadMedia(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') uploadedBy: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadMediaDto,
    @Req()
    request: {
      headers: Record<string, string | string[] | undefined>;
    },
  ) {
    const hostHeader = request.headers.host;

    if (!hostHeader) {
      throw new BadRequestException('Request host header is required');
    }

    const forwardedProtocol = request.headers['x-forwarded-proto'];
    const protocolHeader = Array.isArray(forwardedProtocol)
      ? forwardedProtocol[0]
      : forwardedProtocol;
    const protocol = protocolHeader?.split(',')[0]?.trim() || 'http';

    return {
      message: 'Media asset uploaded successfully',
      data: await this.mediaService.uploadMedia(
        bakeryId,
        uploadedBy,
        file,
        dto,
        `${protocol}://${hostHeader}`,
      ),
    };
  }

  @ApiOperation({
    summary: 'Create a media asset record',
  })
  @ApiBody({ type: CreateMediaDto })
  @ApiCreatedResponse({ description: 'Media asset created successfully.' })
  @Post()
  async createMedia(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') uploadedBy: string,
    @Body() dto: CreateMediaDto,
  ) {
    return {
      message: 'Media asset created successfully',
      data: await this.mediaService.createMedia(bakeryId, uploadedBy, dto),
    };
  }

  @ApiOperation({
    summary: 'List media assets',
  })
  @Get()
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search media by filename or alt text.',
  })
  @ApiOkResponse({ description: 'Media assets fetched successfully.' })
  async listMedia(
    @CurrentBakery() bakeryId: string,
    @Query() query: QueryMediaDto,
  ) {
    return {
      message: 'Media assets fetched successfully',
      data: await this.mediaService.listMedia(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get a media asset by id',
  })
  @Get(':id')
  @ApiParam({
    name: 'id',
    description: 'Media asset id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Media asset fetched successfully.' })
  async getMedia(
    @CurrentBakery() bakeryId: string,
    @Param('id') mediaId: string,
  ) {
    return {
      message: 'Media asset fetched successfully',
      data: await this.mediaService.getMediaById(bakeryId, mediaId),
    };
  }

  @ApiOperation({
    summary: 'Update a media asset',
  })
  @Patch(':id')
  @ApiParam({
    name: 'id',
    description: 'Media asset id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateMediaDto })
  @ApiOkResponse({ description: 'Media asset updated successfully.' })
  async updateMedia(
    @CurrentBakery() bakeryId: string,
    @Param('id') mediaId: string,
    @Body() dto: UpdateMediaDto,
  ) {
    return {
      message: 'Media asset updated successfully',
      data: await this.mediaService.updateMedia(bakeryId, mediaId, dto),
    };
  }

  @ApiOperation({
    summary: 'Delete a media asset',
  })
  @Delete(':id')
  @ApiParam({
    name: 'id',
    description: 'Media asset id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Media asset deleted successfully.' })
  async removeMedia(
    @CurrentBakery() bakeryId: string,
    @Param('id') mediaId: string,
  ) {
    await this.mediaService.removeMedia(bakeryId, mediaId);
    return {
      message: 'Media asset deleted successfully',
      data: null,
    };
  }
}
