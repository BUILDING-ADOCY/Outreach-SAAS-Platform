import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { BakeryModule } from '../bakery/bakery.module';
import { LocationModule } from '../location/location.module';
import { MenuModule } from '../menu/menu.module';
import { OrderModule } from '../order/order.module';
import { CartController } from './cart.controller';
import { PublicCartController } from './public-cart.controller';
import { CartService } from './cart.service';
import { CheckoutService } from './checkout.service';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { CheckoutSession } from './entities/checkout-session.entity';
import { Product } from '../menu/entities/product.entity';
import { ProductVariant } from '../menu/entities/product-variant.entity';
import { ProductLocationAvailability } from '../menu/entities/product-location-availability.entity';
import { Location } from '../location/entities/location.entity';
import { Customer } from '../customer/entities/customer.entity';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Cart,
      CartItem,
      CheckoutSession,
      Product,
      ProductVariant,
      ProductLocationAvailability,
      Location,
      Customer,
      BakerySettings,
    ]),
    BakeryModule,
    MenuModule,
    LocationModule,
    OrderModule,
    AuditModule,
  ],
  controllers: [CartController, PublicCartController],
  providers: [CartService, CheckoutService],
  exports: [CartService, CheckoutService],
})
export class CartModule {}
