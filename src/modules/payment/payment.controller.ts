import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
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
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PaymentService } from './payment.service';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'Create a payment intent',
  })
  @Post('intents')
  @ApiBody({ type: CreatePaymentIntentDto })
  @ApiCreatedResponse({
    description: 'Payment intent created successfully.',
  })
  async createPaymentIntent(
    @CurrentBakery() bakeryId: string,
    @Body() dto: CreatePaymentIntentDto,
  ) {
    return {
      message: 'Payment intent created successfully',
      data: await this.paymentService.createPaymentIntent(bakeryId, dto),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'Verify a payment result',
  })
  @Post('verify')
  @ApiBody({ type: VerifyPaymentDto })
  @ApiOkResponse({ description: 'Payment verified successfully.' })
  async verifyPayment(
    @CurrentBakery() bakeryId: string,
    @Body() dto: VerifyPaymentDto,
  ) {
    return {
      message: 'Payment verified successfully',
      data: await this.paymentService.verifyPayment(bakeryId, dto),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Refund a captured payment',
  })
  @Post('refund')
  @ApiBody({ type: RefundPaymentDto })
  @ApiOkResponse({ description: 'Payment refunded successfully.' })
  async refundPayment(
    @CurrentBakery() bakeryId: string,
    @Body() dto: RefundPaymentDto,
  ) {
    return {
      message: 'Payment refunded successfully',
      data: await this.paymentService.refundPayment(bakeryId, dto),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'List payments for an order',
  })
  @Get('order/:orderId')
  @ApiParam({
    name: 'orderId',
    description: 'Order id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Order payments fetched successfully.' })
  async listOrderPayments(
    @CurrentBakery() bakeryId: string,
    @Param('orderId') orderId: string,
  ) {
    return {
      message: 'Order payments fetched successfully',
      data: await this.paymentService.listOrderPayments(bakeryId, orderId),
    };
  }
}
