import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { PromotionService } from './promotion.service';

@ApiTags('Promotions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('promotions')
export class PromotionController {
  constructor(private readonly promotionService: PromotionService) {}

  @ApiOperation({
    summary: 'List bakery promotions',
  })
  @ApiOkResponse({ description: 'Promotions fetched successfully.' })
  @Get()
  async listPromotions(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Promotions fetched successfully',
      data: await this.promotionService.listPromotions(bakeryId),
    };
  }

  @ApiOperation({
    summary: 'Get a promotion by id',
  })
  @ApiParam({
    name: 'id',
    description: 'Promotion id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Promotion fetched successfully.' })
  @Get(':id')
  async getPromotion(
    @CurrentBakery() bakeryId: string,
    @Param('id') promotionId: string,
  ) {
    return {
      message: 'Promotion fetched successfully',
      data: await this.promotionService.getPromotionById(bakeryId, promotionId),
    };
  }

  @ApiOperation({
    summary: 'Create a promotion',
  })
  @ApiBody({ type: CreatePromotionDto })
  @ApiCreatedResponse({ description: 'Promotion created successfully.' })
  @Post()
  async createPromotion(
    @CurrentBakery() bakeryId: string,
    @Body() dto: CreatePromotionDto,
  ) {
    return {
      message: 'Promotion created successfully',
      data: await this.promotionService.createPromotion(bakeryId, dto),
    };
  }

  @ApiOperation({
    summary: 'Update a promotion',
  })
  @ApiParam({
    name: 'id',
    description: 'Promotion id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdatePromotionDto })
  @ApiOkResponse({ description: 'Promotion updated successfully.' })
  @Patch(':id')
  async updatePromotion(
    @CurrentBakery() bakeryId: string,
    @Param('id') promotionId: string,
    @Body() dto: UpdatePromotionDto,
  ) {
    return {
      message: 'Promotion updated successfully',
      data: await this.promotionService.updatePromotion(
        bakeryId,
        promotionId,
        dto,
      ),
    };
  }

  @ApiOperation({
    summary: 'Delete a promotion',
  })
  @ApiParam({
    name: 'id',
    description: 'Promotion id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Promotion deleted successfully.' })
  @Delete(':id')
  async removePromotion(
    @CurrentBakery() bakeryId: string,
    @Param('id') promotionId: string,
  ) {
    await this.promotionService.removePromotion(bakeryId, promotionId);

    return {
      message: 'Promotion deleted successfully',
      data: null,
    };
  }
}
