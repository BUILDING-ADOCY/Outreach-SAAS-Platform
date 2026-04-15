import { Body, Controller, Param, Post, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { BadRequestException } from '@nestjs/common';
import { BakeryService } from '../bakery/bakery.service';
import { Idempotent } from '../../common/decorators/idempotent.decorator';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PaymentService } from './payment.service';

@ApiTags('Public Storefront Payments')
@Controller('public/bakeries/:slug/payments')
export class PublicPaymentController {
  constructor(
    private readonly bakeryService: BakeryService,
    private readonly paymentService: PaymentService,
  ) {}

  @ApiOperation({
    summary: 'Create a public storefront payment intent',
  })
  @ApiParam({
    name: 'slug',
    description: 'Bakery slug',
    example: 'sweet-crumbs',
  })
  @ApiBody({ type: CreatePaymentIntentDto })
  @ApiCreatedResponse({
    description: 'Public storefront payment intent created successfully.',
  })
  @Post('intents')
  @Idempotent({ scope: 'storefront:payments:create-intent' })
  async createPublicPaymentIntent(
    @Param('slug') slug: string,
    @Body() dto: CreatePaymentIntentDto,
    @Req() request: { correlationId?: string },
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);

    if (!bakery.settings?.allowOnlineOrders) {
      throw new BadRequestException(
        'Online ordering is disabled for this bakery',
      );
    }

    return {
      message: 'Public storefront payment intent created successfully',
      data: await this.paymentService.createPaymentIntent(
        bakery.id,
        dto,
        undefined,
        request.correlationId,
      ),
    };
  }

  @ApiOperation({
    summary: 'Verify a public storefront payment',
  })
  @ApiParam({
    name: 'slug',
    description: 'Bakery slug',
    example: 'sweet-crumbs',
  })
  @ApiBody({ type: VerifyPaymentDto })
  @ApiOkResponse({
    description: 'Public storefront payment verified successfully.',
  })
  @Post('verify')
  async verifyPublicPayment(
    @Param('slug') slug: string,
    @Body() dto: VerifyPaymentDto,
    @Req() request: { correlationId?: string },
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);

    return {
      message: 'Public storefront payment verified successfully',
      data: await this.paymentService.verifyPayment(
        bakery.id,
        dto,
        undefined,
        request.correlationId,
      ),
    };
  }
}
