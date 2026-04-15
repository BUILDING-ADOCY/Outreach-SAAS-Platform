import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BakeryModule } from '../bakery/bakery.module';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Order } from '../order/entities/order.entity';
import { PaymentController } from './payment.controller';
import { PaymentWebhookController } from './payment-webhook.controller';
import { PublicPaymentController } from './public-payment.controller';
import { PaymentService } from './payment.service';
import { Payment } from './entities/payment.entity';
import { PaymentWebhookEvent } from './entities/payment-webhook-event.entity';
import { Refund } from './entities/refund.entity';
import { RazorpayStrategy } from './strategies/razorpay.strategy';
import { SquareStrategy } from './strategies/square.strategy';
import { StripeStrategy } from './strategies/stripe.strategy';

@Module({
  imports: [
    BakeryModule,
    TypeOrmModule.forFeature([
      Payment,
      PaymentWebhookEvent,
      Refund,
      Order,
      BakerySettings,
    ]),
  ],
  controllers: [
    PaymentController,
    PaymentWebhookController,
    PublicPaymentController,
  ],
  providers: [PaymentService, StripeStrategy, SquareStrategy, RazorpayStrategy],
  exports: [PaymentService, TypeOrmModule],
})
export class PaymentModule {}
