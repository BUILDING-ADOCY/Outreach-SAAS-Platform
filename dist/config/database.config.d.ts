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
export declare const DATABASE_ENTITIES: (typeof BakerySettings | typeof Bakery | typeof User | typeof Payment | typeof Order | typeof Category | typeof Product | typeof ProductVariant | typeof OrderItem | typeof Customer | typeof Media)[];
export declare const databaseConfig: (() => {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
}>;
export declare const getTypeOrmConfig: () => TypeOrmModuleOptions;
