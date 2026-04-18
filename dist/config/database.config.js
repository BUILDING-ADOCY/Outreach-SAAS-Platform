"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTypeOrmConfig = exports.databaseConfig = exports.DATABASE_ENTITIES = void 0;
const config_1 = require("@nestjs/config");
const bakery_settings_entity_1 = require("../modules/bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../modules/bakery/entities/bakery.entity");
const audit_log_entity_1 = require("../modules/audit/entities/audit-log.entity");
const customer_entity_1 = require("../modules/customer/entities/customer.entity");
const bakery_identity_member_entity_1 = require("../modules/identity-client/entities/bakery-identity-member.entity");
const idempotency_key_entity_1 = require("../modules/idempotency/entities/idempotency-key.entity");
const location_entity_1 = require("../modules/location/entities/location.entity");
const media_entity_1 = require("../modules/media/entities/media.entity");
const inventory_staging_transaction_entity_1 = require("../modules/inventory-intelligence/entities/inventory-staging-transaction.entity");
const inventory_upload_error_entity_1 = require("../modules/inventory-intelligence/entities/inventory-upload-error.entity");
const inventory_upload_file_entity_1 = require("../modules/inventory-intelligence/entities/inventory-upload-file.entity");
const inventory_upload_mapping_entity_1 = require("../modules/inventory-intelligence/entities/inventory-upload-mapping.entity");
const inventory_upload_row_entity_1 = require("../modules/inventory-intelligence/entities/inventory-upload-row.entity");
const inventory_upload_entity_1 = require("../modules/inventory-intelligence/entities/inventory-upload.entity");
const stock_batch_entity_1 = require("../modules/inventory-intelligence/entities/stock-batch.entity");
const stock_threshold_entity_1 = require("../modules/inventory-intelligence/entities/stock-threshold.entity");
const category_entity_1 = require("../modules/menu/entities/category.entity");
const inventory_movement_entity_1 = require("../modules/menu/entities/inventory-movement.entity");
const inventory_stock_entity_1 = require("../modules/menu/entities/inventory-stock.entity");
const product_location_availability_entity_1 = require("../modules/menu/entities/product-location-availability.entity");
const product_variant_entity_1 = require("../modules/menu/entities/product-variant.entity");
const product_entity_1 = require("../modules/menu/entities/product.entity");
const app_notification_entity_1 = require("../modules/notification/entities/app-notification.entity");
const notification_delivery_entity_1 = require("../modules/notification/entities/notification-delivery.entity");
const order_item_entity_1 = require("../modules/order/entities/order-item.entity");
const order_event_entity_1 = require("../modules/order/entities/order-event.entity");
const order_entity_1 = require("../modules/order/entities/order.entity");
const lead_activity_entity_1 = require("../modules/outreach/entities/lead-activity.entity");
const lead_proposal_entity_1 = require("../modules/outreach/entities/lead-proposal.entity");
const lead_entity_1 = require("../modules/outreach/entities/lead.entity");
const cart_entity_1 = require("../modules/cart/entities/cart.entity");
const cart_item_entity_1 = require("../modules/cart/entities/cart-item.entity");
const checkout_session_entity_1 = require("../modules/cart/entities/checkout-session.entity");
const domain_event_entity_1 = require("../modules/outbox/entities/domain-event.entity");
const external_mapping_entity_1 = require("../modules/pos/entities/external-mapping.entity");
const pos_connection_entity_1 = require("../modules/pos/entities/pos-connection.entity");
const sync_job_entity_1 = require("../modules/pos/entities/sync-job.entity");
const payment_entity_1 = require("../modules/payment/entities/payment.entity");
const payment_webhook_event_entity_1 = require("../modules/payment/entities/payment-webhook-event.entity");
const refund_entity_1 = require("../modules/payment/entities/refund.entity");
exports.DATABASE_ENTITIES = [
    bakery_entity_1.Bakery,
    bakery_settings_entity_1.BakerySettings,
    audit_log_entity_1.AuditLog,
    bakery_identity_member_entity_1.BakeryIdentityMember,
    location_entity_1.Location,
    inventory_upload_entity_1.InventoryUpload,
    inventory_upload_file_entity_1.InventoryUploadFile,
    inventory_upload_row_entity_1.InventoryUploadRow,
    inventory_upload_error_entity_1.InventoryUploadError,
    inventory_upload_mapping_entity_1.InventoryUploadMapping,
    inventory_staging_transaction_entity_1.InventoryStagingTransaction,
    stock_batch_entity_1.StockBatch,
    stock_threshold_entity_1.StockThreshold,
    category_entity_1.Category,
    product_entity_1.Product,
    product_variant_entity_1.ProductVariant,
    inventory_movement_entity_1.InventoryMovement,
    inventory_stock_entity_1.InventoryStock,
    product_location_availability_entity_1.ProductLocationAvailability,
    app_notification_entity_1.AppNotification,
    notification_delivery_entity_1.NotificationDelivery,
    customer_entity_1.Customer,
    cart_entity_1.Cart,
    cart_item_entity_1.CartItem,
    checkout_session_entity_1.CheckoutSession,
    idempotency_key_entity_1.IdempotencyKeyRecord,
    order_entity_1.Order,
    order_item_entity_1.OrderItem,
    order_event_entity_1.OrderEvent,
    domain_event_entity_1.DomainEvent,
    pos_connection_entity_1.PosConnection,
    external_mapping_entity_1.ExternalMapping,
    sync_job_entity_1.SyncJob,
    payment_entity_1.Payment,
    payment_webhook_event_entity_1.PaymentWebhookEvent,
    refund_entity_1.Refund,
    media_entity_1.Media,
    lead_entity_1.Lead,
    lead_activity_entity_1.LeadActivity,
    lead_proposal_entity_1.LeadProposal,
];
exports.databaseConfig = (0, config_1.registerAs)('database', () => ({
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USERNAME ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: process.env.DATABASE_NAME ?? 'outreach_bakery',
    ssl: (process.env.DATABASE_SSL ?? 'false') === 'true',
    poolSize: parseInt(process.env.DATABASE_POOL_SIZE ?? '10', 10),
    connectionTimeoutMs: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT_MS ?? '5000', 10),
    retryAttempts: parseInt(process.env.DATABASE_RETRY_ATTEMPTS ?? '3', 10),
    retryDelayMs: parseInt(process.env.DATABASE_RETRY_DELAY_MS ?? '1500', 10),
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
    ssl: (process.env.DATABASE_SSL ?? 'false') === 'true'
        ? { rejectUnauthorized: false }
        : false,
    retryAttempts: parseInt(process.env.DATABASE_RETRY_ATTEMPTS ?? '3', 10),
    retryDelay: parseInt(process.env.DATABASE_RETRY_DELAY_MS ?? '1500', 10),
    extra: {
        max: parseInt(process.env.DATABASE_POOL_SIZE ?? '10', 10),
        connectionTimeoutMillis: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT_MS ?? '5000', 10),
        application_name: process.env.APP_NAME ?? 'Bakestake Backend',
    },
});
exports.getTypeOrmConfig = getTypeOrmConfig;
