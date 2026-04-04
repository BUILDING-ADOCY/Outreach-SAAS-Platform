import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AnalyticsRangeDto } from './dto/analytics-range.dto';
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @ApiOperation({
    summary: 'Get analytics overview',
  })
  @Get('overview')
  @ApiQuery({
    name: 'dateFrom',
    required: false,
    type: String,
    description: 'ISO date lower bound.',
  })
  @ApiQuery({
    name: 'dateTo',
    required: false,
    type: String,
    description: 'ISO date upper bound.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Max number of ranked rows to return.',
  })
  @ApiOkResponse({ description: 'Analytics overview fetched successfully.' })
  async getOverview(
    @CurrentBakery() bakeryId: string,
    @Query() query: AnalyticsRangeDto,
  ) {
    return {
      message: 'Analytics overview fetched successfully',
      data: await this.analyticsService.getOverview(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get top-selling products',
  })
  @Get('top-products')
  @ApiQuery({
    name: 'dateFrom',
    required: false,
    type: String,
    description: 'ISO date lower bound.',
  })
  @ApiQuery({
    name: 'dateTo',
    required: false,
    type: String,
    description: 'ISO date upper bound.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Max number of ranked rows to return.',
  })
  @ApiOkResponse({ description: 'Top products fetched successfully.' })
  async getTopProducts(
    @CurrentBakery() bakeryId: string,
    @Query() query: AnalyticsRangeDto,
  ) {
    return {
      message: 'Top products fetched successfully',
      data: await this.analyticsService.getTopProducts(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get order counts by status',
  })
  @Get('orders-by-status')
  @ApiQuery({
    name: 'dateFrom',
    required: false,
    type: String,
    description: 'ISO date lower bound.',
  })
  @ApiQuery({
    name: 'dateTo',
    required: false,
    type: String,
    description: 'ISO date upper bound.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Max number of ranked rows to return.',
  })
  @ApiOkResponse({ description: 'Orders by status fetched successfully.' })
  async getOrdersByStatus(
    @CurrentBakery() bakeryId: string,
    @Query() query: AnalyticsRangeDto,
  ) {
    return {
      message: 'Orders by status fetched successfully',
      data: await this.analyticsService.getOrdersByStatus(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get sales totals by date range',
  })
  @Get('sales')
  @ApiQuery({
    name: 'dateFrom',
    required: false,
    type: String,
    description: 'ISO date lower bound.',
  })
  @ApiQuery({
    name: 'dateTo',
    required: false,
    type: String,
    description: 'ISO date upper bound.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Max number of ranked rows to return.',
  })
  @ApiOkResponse({ description: 'Sales by date range fetched successfully.' })
  async getSalesByDateRange(
    @CurrentBakery() bakeryId: string,
    @Query() query: AnalyticsRangeDto,
  ) {
    return {
      message: 'Sales by date range fetched successfully',
      data: await this.analyticsService.getSalesByDateRange(bakeryId, query),
    };
  }
}
