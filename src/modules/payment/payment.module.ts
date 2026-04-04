import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Order } from '../order/entities/order.entity';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { Payment } from './entities/payment.entity';
import { RazorpayStrategy } from './strategies/razorpay.strategy';
import { SquareStrategy } from './strategies/square.strategy';
import { StripeStrategy } from './strategies/stripe.strategy';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Order, BakerySettings])],
  controllers: [PaymentController],
  providers: [PaymentService, StripeStrategy, SquareStrategy, RazorpayStrategy],
  exports: [PaymentService, TypeOrmModule],
})
export class PaymentModule {}
