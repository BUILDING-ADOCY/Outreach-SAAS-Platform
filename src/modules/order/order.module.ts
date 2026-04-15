import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BakeryModule } from '../bakery/bakery.module';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Customer } from '../customer/entities/customer.entity';
import { Location } from '../location/entities/location.entity';
import { InventoryStock } from '../menu/entities/inventory-stock.entity';
import { ProductLocationAvailability } from '../menu/entities/product-location-availability.entity';
import { ProductVariant } from '../menu/entities/product-variant.entity';
import { Product } from '../menu/entities/product.entity';
import { NotificationModule } from '../notification/notification.module';
import { OutboxModule } from '../outbox/outbox.module';
import { OrderController } from './order.controller';
import { PublicOrderController } from './public-order.controller';
import { OrderService } from './order.service';
import { OrderEvent } from './entities/order-event.entity';
import { OrderItem } from './entities/order-item.entity';
import { Order } from './entities/order.entity';

@Module({
  imports: [
    BakeryModule,
    NotificationModule,
    OutboxModule,
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      OrderEvent,
      Product,
      ProductVariant,
      ProductLocationAvailability,
      InventoryStock,
      Customer,
      BakerySettings,
      Location,
    ]),
  ],
  controllers: [OrderController, PublicOrderController],
  providers: [OrderService],
  exports: [OrderService, TypeOrmModule],
})
export class OrderModule {}
