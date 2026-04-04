import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../modules/auth/entities/user.entity';
import { BakerySettings } from '../modules/bakery/entities/bakery-settings.entity';
import { Bakery } from '../modules/bakery/entities/bakery.entity';
import { Customer } from '../modules/customer/entities/customer.entity';
import { Media } from '../modules/media/entities/media.entity';
import { Category } from '../modules/menu/entities/category.entity';
import { ProductVariant } from '../modules/menu/entities/product-variant.entity';
import { Product } from '../modules/menu/entities/product.entity';
import { OrderItem } from '../modules/order/entities/order-item.entity';
import { Order } from '../modules/order/entities/order.entity';
import { Payment } from '../modules/payment/entities/payment.entity';

export const DATABASE_ENTITIES = [
  Bakery,
  BakerySettings,
  User,
  Category,
  Product,
  ProductVariant,
  Customer,
  Order,
  OrderItem,
  Payment,
  Media,
];

export const databaseConfig = registerAs('database', () => ({
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USERNAME ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'outreach_bakery',
}));

export const getTypeOrmConfig = (): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USERNAME ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'outreach_bakery',
  entities: DATABASE_ENTITIES,
  migrations: ['dist/src/database/migrations/*.js'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  autoLoadEntities: false,
});
