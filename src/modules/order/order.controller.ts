import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListOrdersDto } from './dto/list-orders.dto';
import { AddInternalOrderNoteDto } from './dto/add-internal-order-note.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderService } from './order.service';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @ApiOperation({
    summary: 'Create an order',
    description:
      'Creates a bakery-scoped order and calculates all totals server-side.',
  })
  @ApiBody({ type: CreateOrderDto })
  @ApiCreatedResponse({ description: 'Order created successfully.' })
  @Post()
  @Idempotent({ scope: 'orders:create' })
  async createOrder(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string,
    @Body() dto: CreateOrderDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Order created successfully',
      data: await this.orderService.createOrder(bakeryId, dto, {
        actorIdentityUserId,
        correlationId: request.correlationId,
      }),
    };
  }

  @ApiOperation({
    summary: 'List bakery orders',
  })
  @Get()
  @ApiQuery({
    name: 'status',
    required: false,
    enum: OrderStatus,
    description: 'Filter by order status.',
  })
  @ApiQuery({
    name: 'paymentStatus',
    required: false,
    enum: PaymentStatus,
    description: 'Filter by payment status.',
  })
  @ApiQuery({
    name: 'customerId',
    required: false,
    type: String,
    description: 'Filter by customer id.',
  })
  @ApiQuery({
    name: 'orderNumber',
    required: false,
    type: String,
    description: 'Filter by order number.',
  })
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
  @ApiOkResponse({ description: 'Orders fetched successfully.' })
  async listOrders(
    @CurrentBakery() bakeryId: string,
    @Query() query: ListOrdersDto,
  ) {
    return {
      message: 'Orders fetched successfully',
      data: await this.orderService.listOrders(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get an order by id',
  })
  @Get(':id')
  @ApiParam({
    name: 'id',
    description: 'Order id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Order fetched successfully.' })
  async getOrder(
    @CurrentBakery() bakeryId: string,
    @Param('id') orderId: string,
  ) {
    return {
      message: 'Order fetched successfully',
      data: await this.orderService.getOrderById(bakeryId, orderId),
    };
  }

  @ApiOperation({
    summary: 'Update order status',
  })
  @Patch(':id/status')
  @ApiParam({
    name: 'id',
    description: 'Order id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateOrderStatusDto })
  @ApiOkResponse({ description: 'Order status updated successfully.' })
  async updateOrderStatus(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string,
    @Param('id') orderId: string,
    @Body() dto: UpdateOrderStatusDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Order status updated successfully',
      data: await this.orderService.updateOrderStatus(
        bakeryId,
        orderId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Cancel an order',
  })
  @Patch(':id/cancel')
  @ApiParam({
    name: 'id',
    description: 'Order id',
    format: 'uuid',
  })
  @ApiBody({ type: CancelOrderDto })
  @ApiOkResponse({ description: 'Order cancelled successfully.' })
  async cancelOrder(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string,
    @Param('id') orderId: string,
    @Body() dto: CancelOrderDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Order cancelled successfully',
      data: await this.orderService.cancelOrder(
        bakeryId,
        orderId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Add an internal CRM note to an order',
  })
  @Post(':id/internal-notes')
  @ApiParam({
    name: 'id',
    description: 'Order id',
    format: 'uuid',
  })
  @ApiBody({ type: AddInternalOrderNoteDto })
  @ApiOkResponse({ description: 'Internal order note added successfully.' })
  async addInternalOrderNote(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string,
    @Param('id') orderId: string,
    @Body() dto: AddInternalOrderNoteDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Internal order note added successfully',
      data: await this.orderService.addInternalOrderNote(
        bakeryId,
        orderId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }
}
