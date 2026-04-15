import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bakery } from '../bakery/entities/bakery.entity';
import { IdentityClientModule } from '../identity-client/identity-client.module';
import { CategoryController } from './category.controller';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { ProductController } from './product.controller';
import { MenuService } from './menu.service';
import { Category } from './entities/category.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';
import { InventoryStock } from './entities/inventory-stock.entity';
import { ProductLocationAvailability } from './entities/product-location-availability.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';

@Module({
  imports: [
    IdentityClientModule,
    TypeOrmModule.forFeature([
      Bakery,
      Category,
      Product,
      ProductVariant,
      InventoryMovement,
      InventoryStock,
      ProductLocationAvailability,
    ]),
  ],
  controllers: [CategoryController, ProductController, InventoryController],
  providers: [MenuService, InventoryService],
  exports: [MenuService, InventoryService, TypeOrmModule],
})
export class MenuModule {}
