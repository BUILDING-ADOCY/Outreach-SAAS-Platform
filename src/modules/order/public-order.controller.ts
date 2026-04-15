import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { BakeryService } from '../bakery/bakery.service';
import { Idempotent } from '../../common/decorators/idempotent.decorator';
import { CreatePublicOrderDto } from './dto/create-public-order.dto';
import { OrderService } from './order.service';

@ApiTags('Public Storefront Orders')
@Controller('public/bakeries/:slug/orders')
export class PublicOrderController {
  constructor(
    private readonly bakeryService: BakeryService,
    private readonly orderService: OrderService,
  ) {}

  @ApiOperation({
    summary: 'Create a public storefront order',
  })
  @ApiParam({
    name: 'slug',
    description: 'Bakery slug',
    example: 'sweet-crumbs',
  })
  @ApiBody({ type: CreatePublicOrderDto })
  @ApiCreatedResponse({
    description: 'Public storefront order created successfully.',
  })
  @Post()
  @Idempotent({ scope: 'storefront:orders:create' })
  async createPublicOrder(
    @Param('slug') slug: string,
    @Body() dto: CreatePublicOrderDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Public storefront order created successfully',
      data: await this.orderService.createPublicOrder(
        slug,
        dto,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Get a public storefront order summary',
  })
  @ApiParam({
    name: 'slug',
    description: 'Bakery slug',
    example: 'sweet-crumbs',
  })
  @ApiParam({
    name: 'id',
    description: 'Order id',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Public storefront order fetched successfully.',
  })
  @Get(':id')
  async getPublicOrder(
    @Param('slug') slug: string,
    @Param('id') orderId: string,
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);

    return {
      message: 'Public storefront order fetched successfully',
      data: {
        bakery: {
          id: bakery.id,
          name: bakery.name,
          slug: bakery.slug,
          logoUrl: bakery.logoUrl,
          bannerUrl: bakery.bannerUrl,
          currency: bakery.settings?.currency ?? 'USD',
          allowCashOnDelivery: bakery.settings?.allowCashOnDelivery ?? false,
          defaultPaymentProvider:
            bakery.settings?.defaultPaymentProvider ?? null,
        },
        order: await this.orderService.getOrderById(bakery.id, orderId),
      },
    };
  }
}
