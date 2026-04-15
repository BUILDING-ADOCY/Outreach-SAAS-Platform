import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { AuthenticatedHttpRequest } from '../../common/interfaces/http-transport.interface';
import { PaymentService } from './payment.service';

@ApiExcludeController()
@Controller('payments/webhooks')
export class PaymentWebhookController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  async handleStripeWebhook(
    @Headers('stripe-signature') signature: string | undefined,
    @Body() payload: Record<string, unknown>,
    @Req()
    request: AuthenticatedHttpRequest & {
      rawBody?: Buffer;
      headers: Record<string, string | string[] | undefined>;
    },
  ) {
    return {
      message: 'Stripe webhook processed successfully',
      data: await this.paymentService.processStripeWebhook({
        signature,
        rawBody: request.rawBody,
        payload,
        correlationId: request.correlationId,
      }),
    };
  }
}
