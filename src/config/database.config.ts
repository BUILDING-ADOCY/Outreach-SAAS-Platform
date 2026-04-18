import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { BakerySettings } from '../modules/bakery/entities/bakery-settings.entity';
import { Bakery } from '../modules/bakery/entities/bakery.entity';
import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { Customer } from '../modules/customer/entities/customer.entity';
import { BakeryIdentityMember } from '../modules/identity-client/entities/bakery-identity-member.entity';
import { IdempotencyKeyRecord } from '../modules/idempotency/entities/idempotency-key.entity';
import { Location } from '../modules/location/entities/location.entity';
import { Media } from '../modules/media/entities/media.entity';
import { InventoryStagingTransaction } from '../modules/inventory-intelligence/entities/inventory-staging-transaction.entity';
import { InventoryUploadError } from '../modules/inventory-intelligence/entities/inventory-upload-error.entity';
import { InventoryUploadFile } from '../modules/inventory-intelligence/entities/inventory-upload-file.entity';
import { InventoryUploadMapping } from '../modules/inventory-intelligence/entities/inventory-upload-mapping.entity';
import { InventoryUploadRow } from '../modules/inventory-intelligence/entities/inventory-upload-row.entity';
import { InventoryUpload } from '../modules/inventory-intelligence/entities/inventory-upload.entity';
import { StockBatch } from '../modules/inventory-intelligence/entities/stock-batch.entity';
import { StockThreshold } from '../modules/inventory-intelligence/entities/stock-threshold.entity';
import { Category } from '../modules/menu/entities/category.entity';
import { InventoryMovement } from '../modules/menu/entities/inventory-movement.entity';
import { InventoryStock } from '../modules/menu/entities/inventory-stock.entity';
import { ProductLocationAvailability } from '../modules/menu/entities/product-location-availability.entity';
import { ProductVariant } from '../modules/menu/entities/product-variant.entity';
import { Product } from '../modules/menu/entities/product.entity';
import { AppNotification } from '../modules/notification/entities/app-notification.entity';
import { NotificationDelivery } from '../modules/notification/entities/notification-delivery.entity';
import { OrderItem } from '../modules/order/entities/order-item.entity';
import { OrderEvent } from '../modules/order/entities/order-event.entity';
import { Order } from '../modules/order/entities/order.entity';
import { LeadActivity } from '../modules/outreach/entities/lead-activity.entity';
import { LeadProposal } from '../modules/outreach/entities/lead-proposal.entity';
import { Lead } from '../modules/outreach/entities/lead.entity';
import { Cart } from '../modules/cart/entities/cart.entity';
import { CartItem } from '../modules/cart/entities/cart-item.entity';
import { CheckoutSession } from '../modules/cart/entities/checkout-session.entity';
import { DomainEvent } from '../modules/outbox/entities/domain-event.entity';
import { ExternalMapping } from '../modules/pos/entities/external-mapping.entity';
import { PosConnection } from '../modules/pos/entities/pos-connection.entity';
import { SyncJob } from '../modules/pos/entities/sync-job.entity';
import { Payment } from '../modules/payment/entities/payment.entity';
import { PaymentWebhookEvent } from '../modules/payment/entities/payment-webhook-event.entity';
import { Refund } from '../modules/payment/entities/refund.entity';

export const DATABASE_ENTITIES = [
  Bakery,
  BakerySettings,
  AuditLog,
  BakeryIdentityMember,
  Location,
  InventoryUpload,
  InventoryUploadFile,
  InventoryUploadRow,
  InventoryUploadError,
  InventoryUploadMapping,
  InventoryStagingTransaction,
  StockBatch,
  StockThreshold,
  Category,
  Product,
  ProductVariant,
  InventoryMovement,
  InventoryStock,
  ProductLocationAvailability,
  AppNotification,
  NotificationDelivery,
  Customer,
  Cart,
  CartItem,
  CheckoutSession,
  IdempotencyKeyRecord,
  Order,
  OrderItem,
  OrderEvent,
  DomainEvent,
  PosConnection,
  ExternalMapping,
  SyncJob,
  Payment,
  PaymentWebhookEvent,
  Refund,
  Media,
  Lead,
  LeadActivity,
  LeadProposal,
];

export const databaseConfig = registerAs('database', () => ({
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USERNAME ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'outreach_bakery',
  ssl: (process.env.DATABASE_SSL ?? 'false') === 'true',
  poolSize: parseInt(process.env.DATABASE_POOL_SIZE ?? '10', 10),
  connectionTimeoutMs: parseInt(
    process.env.DATABASE_CONNECTION_TIMEOUT_MS ?? '5000',
    10,
  ),
  retryAttempts: parseInt(process.env.DATABASE_RETRY_ATTEMPTS ?? '3', 10),
  retryDelayMs: parseInt(process.env.DATABASE_RETRY_DELAY_MS ?? '1500', 10),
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
  ssl:
    (process.env.DATABASE_SSL ?? 'false') === 'true'
      ? { rejectUnauthorized: false }
      : false,
  retryAttempts: parseInt(process.env.DATABASE_RETRY_ATTEMPTS ?? '3', 10),
  retryDelay: parseInt(process.env.DATABASE_RETRY_DELAY_MS ?? '1500', 10),
  extra: {
    max: parseInt(process.env.DATABASE_POOL_SIZE ?? '10', 10),
    connectionTimeoutMillis: parseInt(
      process.env.DATABASE_CONNECTION_TIMEOUT_MS ?? '5000',
      10,
    ),
    application_name: process.env.APP_NAME ?? 'Bakestake Backend',
  },
});
