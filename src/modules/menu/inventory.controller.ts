import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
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
import { Idempotent } from '../../common/decorators/idempotent.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { InventoryStockStatus } from '../../common/enums/inventory-stock-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdjustInventoryDto } from './dto/adjust-inventory.dto';
import { QueryInventoryMovementsDto } from './dto/query-inventory-movements.dto';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { InventoryService } from './inventory.service';

@ApiTags('Menu Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('menu/inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @ApiOperation({
    summary: 'Get bakery inventory summary',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category id.',
  })
  @ApiQuery({
    name: 'published',
    required: false,
    type: Boolean,
    description: 'Filter by storefront publication status.',
  })
  @ApiQuery({
    name: 'available',
    required: false,
    type: Boolean,
    description: 'Filter by manual availability toggle.',
  })
  @ApiQuery({
    name: 'stockStatus',
    required: false,
    enum: InventoryStockStatus,
    description: 'Filter by computed stock status.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search products by name, description, or SKU.',
  })
  @ApiOkResponse({ description: 'Inventory summary fetched successfully.' })
  @Get('summary')
  async getInventorySummary(
    @CurrentBakery() bakeryId: string,
    @Query() query: QueryInventoryDto,
  ) {
    return {
      message: 'Inventory summary fetched successfully',
      data: await this.inventoryService.getInventorySummary(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get low-stock and out-of-stock alerts',
  })
  @ApiOkResponse({ description: 'Inventory alerts fetched successfully.' })
  @Get('alerts')
  async getInventoryAlerts(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Inventory alerts fetched successfully',
      data: await this.inventoryService.getInventoryAlerts(bakeryId),
    };
  }

  @ApiOperation({
    summary: 'List inventory movements for a product',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product id',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Inventory movements fetched successfully.',
  })
  @Get('products/:productId/movements')
  async listInventoryMovements(
    @CurrentBakery() bakeryId: string,
    @Param('productId') productId: string,
    @Query() query: QueryInventoryMovementsDto,
  ) {
    return {
      message: 'Inventory movements fetched successfully',
      data: await this.inventoryService.listInventoryMovements(
        bakeryId,
        productId,
        query.limit,
      ),
    };
  }

  @ApiOperation({
    summary: 'Adjust stock for a non-variant product',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product id',
    format: 'uuid',
  })
  @ApiBody({ type: AdjustInventoryDto })
  @ApiCreatedResponse({
    description: 'Product inventory adjusted successfully.',
  })
  @Post('products/:productId/adjust')
  @Idempotent({ scope: 'inventory:product-adjust' })
  async adjustProductInventory(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') performedBy: string,
    @Param('productId') productId: string,
    @Body() dto: AdjustInventoryDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Product inventory adjusted successfully',
      data: await this.inventoryService.adjustProductInventory(
        bakeryId,
        productId,
        performedBy,
        dto,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Adjust stock for a product variant',
  })
  @ApiParam({
    name: 'productId',
    description: 'Product id',
    format: 'uuid',
  })
  @ApiParam({
    name: 'variantId',
    description: 'Product variant id',
    format: 'uuid',
  })
  @ApiBody({ type: AdjustInventoryDto })
  @ApiCreatedResponse({
    description: 'Variant inventory adjusted successfully.',
  })
  @Post('products/:productId/variants/:variantId/adjust')
  @Idempotent({ scope: 'inventory:variant-adjust' })
  async adjustVariantInventory(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') performedBy: string,
    @Param('productId') productId: string,
    @Param('variantId') variantId: string,
    @Body() dto: AdjustInventoryDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Variant inventory adjusted successfully',
      data: await this.inventoryService.adjustVariantInventory(
        bakeryId,
        productId,
        variantId,
        performedBy,
        dto,
        request.correlationId,
      ),
    };
  }
}
