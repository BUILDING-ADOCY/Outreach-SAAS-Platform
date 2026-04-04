import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bakery } from '../bakery/entities/bakery.entity';
import { CategoryController } from './category.controller';
import { ProductController } from './product.controller';
import { MenuService } from './menu.service';
import { Category } from './entities/category.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Bakery, Category, Product, ProductVariant]),
  ],
  controllers: [CategoryController, ProductController],
  providers: [MenuService],
  exports: [MenuService, TypeOrmModule],
})
export class MenuModule {}
