"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTypeOrmConfig = exports.databaseConfig = exports.DATABASE_ENTITIES = void 0;
const config_1 = require("@nestjs/config");
const user_entity_1 = require("../modules/auth/entities/user.entity");
const bakery_settings_entity_1 = require("../modules/bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../modules/bakery/entities/bakery.entity");
const customer_entity_1 = require("../modules/customer/entities/customer.entity");
const media_entity_1 = require("../modules/media/entities/media.entity");
const category_entity_1 = require("../modules/menu/entities/category.entity");
const product_variant_entity_1 = require("../modules/menu/entities/product-variant.entity");
const product_entity_1 = require("../modules/menu/entities/product.entity");
const order_item_entity_1 = require("../modules/order/entities/order-item.entity");
const order_entity_1 = require("../modules/order/entities/order.entity");
const payment_entity_1 = require("../modules/payment/entities/payment.entity");
exports.DATABASE_ENTITIES = [
    bakery_entity_1.Bakery,
    bakery_settings_entity_1.BakerySettings,
    user_entity_1.User,
    category_entity_1.Category,
    product_entity_1.Product,
    product_variant_entity_1.ProductVariant,
    customer_entity_1.Customer,
    order_entity_1.Order,
    order_item_entity_1.OrderItem,
    payment_entity_1.Payment,
    media_entity_1.Media,
];
exports.databaseConfig = (0, config_1.registerAs)('database', () => ({
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USERNAME ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: process.env.DATABASE_NAME ?? 'outreach_bakery',
}));
const getTypeOrmConfig = () => ({
    type: 'postgres',
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USERNAME ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: process.env.DATABASE_NAME ?? 'outreach_bakery',
    entities: exports.DATABASE_ENTITIES,
    migrations: ['dist/src/database/migrations/*.js'],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
    autoLoadEntities: false,
});
exports.getTypeOrmConfig = getTypeOrmConfig;
