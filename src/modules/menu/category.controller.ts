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
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
  ApiCreatedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { MenuService } from './menu.service';

@ApiTags('Menu Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('menu/categories')
export class CategoryController {
  constructor(private readonly menuService: MenuService) {}

  @ApiOperation({
    summary: 'Create a product category',
  })
  @ApiBody({ type: CreateCategoryDto })
  @ApiCreatedResponse({ description: 'Category created successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  @ApiForbiddenResponse({
    description: 'The user does not have permission to manage categories.',
  })
  @Post()
  async createCategory(
    @CurrentBakery() bakeryId: string,
    @Body() dto: CreateCategoryDto,
  ) {
    return {
      message: 'Category created successfully',
      data: await this.menuService.createCategory(bakeryId, dto),
    };
  }

  @ApiOperation({
    summary: 'List all bakery categories',
  })
  @Get()
  @ApiOkResponse({ description: 'Categories fetched successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  async listCategories(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Categories fetched successfully',
      data: await this.menuService.listCategories(bakeryId),
    };
  }

  @ApiOperation({
    summary: 'Get a category by id',
  })
  @Get(':id')
  @ApiParam({
    name: 'id',
    description: 'Category id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Category fetched successfully.' })
  async getCategory(
    @CurrentBakery() bakeryId: string,
    @Param('id') categoryId: string,
  ) {
    return {
      message: 'Category fetched successfully',
      data: await this.menuService.getCategoryById(bakeryId, categoryId),
    };
  }

  @ApiOperation({
    summary: 'Update a category',
  })
  @Patch(':id')
  @ApiParam({
    name: 'id',
    description: 'Category id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateCategoryDto })
  @ApiOkResponse({ description: 'Category updated successfully.' })
  async updateCategory(
    @CurrentBakery() bakeryId: string,
    @Param('id') categoryId: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return {
      message: 'Category updated successfully',
      data: await this.menuService.updateCategory(bakeryId, categoryId, dto),
    };
  }

  @ApiOperation({
    summary: 'Delete a category',
  })
  @Delete(':id')
  @ApiParam({
    name: 'id',
    description: 'Category id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Category deleted successfully.' })
  async removeCategory(
    @CurrentBakery() bakeryId: string,
    @Param('id') categoryId: string,
  ) {
    await this.menuService.removeCategory(bakeryId, categoryId);
    return {
      message: 'Category deleted successfully',
      data: null,
    };
  }
}
