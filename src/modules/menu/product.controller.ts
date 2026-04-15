import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiUnauthorizedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { MenuService } from './menu.service';

@ApiTags('Menu Products')
@Controller('menu/products')
export class ProductController {
  constructor(private readonly menuService: MenuService) {}

  @ApiOperation({
    summary: 'Get a public menu by bakery slug',
    description:
      'Returns menu products for storefront use without authentication.',
  })
  @Get('public/:slug')
  @ApiParam({
    name: 'slug',
    description: 'Bakery slug',
    example: 'sweet-crumbs-bakery',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category id.',
  })
  @ApiQuery({
    name: 'featured',
    required: false,
    type: Boolean,
    description: 'Filter only featured products.',
  })
  @ApiQuery({
    name: 'available',
    required: false,
    type: Boolean,
    description: 'Filter only orderable products for storefront sale.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search products by name or SKU.',
  })
  @ApiOkResponse({ description: 'Public menu fetched successfully.' })
  async getPublicMenu(
    @Param('slug') slug: string,
    @Query() query: QueryProductsDto,
  ) {
    return {
      message: 'Public menu fetched successfully',
      data: await this.menuService.getPublicMenu(slug, query),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the authenticated bakery menu',
  })
  @Get('admin/menu')
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category id.',
  })
  @ApiQuery({
    name: 'featured',
    required: false,
    type: Boolean,
    description: 'Filter only featured products.',
  })
  @ApiQuery({
    name: 'available',
    required: false,
    type: Boolean,
    description: 'Filter by manual availability status.',
  })
  @ApiQuery({
    name: 'published',
    required: false,
    type: Boolean,
    description: 'Filter by storefront publication status.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search products by name or SKU.',
  })
  @ApiOkResponse({ description: 'Bakery menu fetched successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  @ApiForbiddenResponse({
    description: 'The user does not have access to this bakery menu.',
  })
  async getAdminMenu(
    @CurrentBakery() bakeryId: string,
    @Query() query: QueryProductsDto,
  ) {
    return {
      message: 'Bakery menu fetched successfully',
      data: await this.menuService.getAdminMenu(bakeryId, query),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a product',
  })
  @Post()
  @ApiBody({ type: CreateProductDto })
  @ApiCreatedResponse({ description: 'Product created successfully.' })
  async createProduct(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') performedBy: string,
    @Body() dto: CreateProductDto,
  ) {
    return {
      message: 'Product created successfully',
      data: await this.menuService.createProduct(bakeryId, dto, performedBy),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List products for the authenticated bakery',
  })
  @Get()
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category id.',
  })
  @ApiQuery({
    name: 'featured',
    required: false,
    type: Boolean,
    description: 'Filter only featured products.',
  })
  @ApiQuery({
    name: 'available',
    required: false,
    type: Boolean,
    description: 'Filter by manual availability status.',
  })
  @ApiQuery({
    name: 'published',
    required: false,
    type: Boolean,
    description: 'Filter by storefront publication status.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search products by name or SKU.',
  })
  @ApiOkResponse({ description: 'Products fetched successfully.' })
  async listProducts(
    @CurrentBakery() bakeryId: string,
    @Query() query: QueryProductsDto,
  ) {
    return {
      message: 'Products fetched successfully',
      data: await this.menuService.listProducts(bakeryId, query),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get a product by id',
  })
  @Get(':id')
  @ApiParam({
    name: 'id',
    description: 'Product id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Product fetched successfully.' })
  async getProduct(
    @CurrentBakery() bakeryId: string,
    @Param('id') productId: string,
  ) {
    return {
      message: 'Product fetched successfully',
      data: await this.menuService.getProductById(bakeryId, productId),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update a product',
  })
  @Patch(':id')
  @ApiParam({
    name: 'id',
    description: 'Product id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateProductDto })
  @ApiOkResponse({ description: 'Product updated successfully.' })
  async updateProduct(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') performedBy: string,
    @Param('id') productId: string,
    @Body() dto: UpdateProductDto,
  ) {
    return {
      message: 'Product updated successfully',
      data: await this.menuService.updateProduct(
        bakeryId,
        productId,
        dto,
        performedBy,
      ),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete a product',
  })
  @Delete(':id')
  @ApiParam({
    name: 'id',
    description: 'Product id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Product deleted successfully.' })
  async removeProduct(
    @CurrentBakery() bakeryId: string,
    @Param('id') productId: string,
  ) {
    await this.menuService.removeProduct(bakeryId, productId);
    return {
      message: 'Product deleted successfully',
      data: null,
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a product variant',
  })
  @Post(':productId/variants')
  @ApiParam({
    name: 'productId',
    description: 'Parent product id',
    format: 'uuid',
  })
  @ApiBody({ type: CreateProductVariantDto })
  @ApiCreatedResponse({
    description: 'Product variant created successfully.',
  })
  async createVariant(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') performedBy: string,
    @Param('productId') productId: string,
    @Body() dto: CreateProductVariantDto,
  ) {
    return {
      message: 'Product variant created successfully',
      data: await this.menuService.createVariant(
        bakeryId,
        productId,
        dto,
        performedBy,
      ),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update a product variant',
  })
  @Patch(':productId/variants/:variantId')
  @ApiParam({
    name: 'productId',
    description: 'Parent product id',
    format: 'uuid',
  })
  @ApiParam({
    name: 'variantId',
    description: 'Product variant id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateProductVariantDto })
  @ApiOkResponse({ description: 'Product variant updated successfully.' })
  async updateVariant(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('id') performedBy: string,
    @Param('productId') productId: string,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateProductVariantDto,
  ) {
    return {
      message: 'Product variant updated successfully',
      data: await this.menuService.updateVariant(
        bakeryId,
        productId,
        variantId,
        dto,
        performedBy,
      ),
    };
  }

  @UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete a product variant',
  })
  @Delete(':productId/variants/:variantId')
  @ApiParam({
    name: 'productId',
    description: 'Parent product id',
    format: 'uuid',
  })
  @ApiParam({
    name: 'variantId',
    description: 'Product variant id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Product variant deleted successfully.' })
  async removeVariant(
    @CurrentBakery() bakeryId: string,
    @Param('productId') productId: string,
    @Param('variantId') variantId: string,
  ) {
    await this.menuService.removeVariant(bakeryId, productId, variantId);
    return {
      message: 'Product variant deleted successfully',
      data: null,
    };
  }
}
