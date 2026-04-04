"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InitialSchema1715600000000 = void 0;
class InitialSchema1715600000000 {
    constructor() {
        this.name = 'InitialSchema1715600000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
        await queryRunner.query(`CREATE TYPE "user_role_enum" AS ENUM ('OWNER', 'ADMIN', 'STAFF', 'CUSTOMER')`);
        await queryRunner.query(`CREATE TYPE "payment_provider_enum" AS ENUM ('STRIPE', 'SQUARE', 'RAZORPAY', 'CASH')`);
        await queryRunner.query(`CREATE TYPE "payment_status_enum" AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TYPE "order_status_enum" AS ENUM ('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TYPE "delivery_type_enum" AS ENUM ('PICKUP', 'DELIVERY', 'DINE_IN')`);
        await queryRunner.query(`
      CREATE TABLE "bakeries" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(150) NOT NULL,
        "slug" character varying(160) NOT NULL,
        "email" character varying(160),
        "phone" character varying(32),
        "address" character varying(255),
        "city" character varying(100),
        "state" character varying(100),
        "country" character varying(100),
        "postalCode" character varying(20),
        "logoUrl" character varying(500),
        "bannerUrl" character varying(500),
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_bakeries_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_bakeries_slug" UNIQUE ("slug")
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "bakery_settings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "currency" character varying(3) NOT NULL DEFAULT 'USD',
        "timezone" character varying(64) NOT NULL DEFAULT 'UTC',
        "orderPrefix" character varying(10) NOT NULL DEFAULT 'ORD',
        "allowOnlineOrders" boolean NOT NULL DEFAULT true,
        "allowCashOnDelivery" boolean NOT NULL DEFAULT true,
        "defaultPaymentProvider" "payment_provider_enum" NOT NULL DEFAULT 'STRIPE',
        "taxRate" numeric(5,2) NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bakery_settings_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_bakery_settings_bakeryId" UNIQUE ("bakeryId"),
        CONSTRAINT "FK_bakery_settings_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "email" character varying(160) NOT NULL,
        "passwordHash" character varying NOT NULL,
        "role" "user_role_enum" NOT NULL DEFAULT 'STAFF',
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "FK_users_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "categories" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "description" text,
        "isActive" boolean NOT NULL DEFAULT true,
        "sortOrder" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_categories_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_categories_bakery_name" UNIQUE ("bakeryId", "name"),
        CONSTRAINT "FK_categories_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "products" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "categoryId" uuid NOT NULL,
        "name" character varying(150) NOT NULL,
        "slug" character varying(180) NOT NULL,
        "description" text,
        "price" numeric(10,2) NOT NULL,
        "compareAtPrice" numeric(10,2),
        "sku" character varying(100),
        "isAvailable" boolean NOT NULL DEFAULT true,
        "isFeatured" boolean NOT NULL DEFAULT false,
        "imageUrl" character varying(500),
        "preparationTimeMinutes" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_products_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_products_bakery_slug" UNIQUE ("bakeryId", "slug"),
        CONSTRAINT "FK_products_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_products_category" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "product_variants" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "productId" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "price" numeric(10,2) NOT NULL,
        "sku" character varying(100),
        "isDefault" boolean NOT NULL DEFAULT false,
        "stockQuantity" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_product_variants_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_product_variants_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "customers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "name" character varying(150) NOT NULL,
        "email" character varying(160),
        "phone" character varying(32),
        "addressLine1" character varying(255),
        "addressLine2" character varying(255),
        "city" character varying(100),
        "state" character varying(100),
        "country" character varying(100),
        "postalCode" character varying(20),
        "notes" text,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_customers_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_customers_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`CREATE INDEX "IDX_customers_bakery_email" ON "customers" ("bakeryId", "email")`);
        await queryRunner.query(`CREATE INDEX "IDX_customers_bakery_phone" ON "customers" ("bakeryId", "phone")`);
        await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "customerId" uuid,
        "orderNumber" character varying(40) NOT NULL,
        "status" "order_status_enum" NOT NULL DEFAULT 'PENDING',
        "subtotal" numeric(10,2) NOT NULL,
        "taxAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "deliveryFee" numeric(10,2) NOT NULL DEFAULT 0,
        "discountAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "totalAmount" numeric(10,2) NOT NULL,
        "notes" text,
        "deliveryType" "delivery_type_enum" NOT NULL,
        "paymentStatus" "payment_status_enum" NOT NULL DEFAULT 'PENDING',
        "placedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_orders_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_orders_bakery_orderNumber" UNIQUE ("bakeryId", "orderNumber"),
        CONSTRAINT "FK_orders_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_orders_customer" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "order_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "orderId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productVariantId" uuid,
        "productNameSnapshot" character varying(150) NOT NULL,
        "variantNameSnapshot" character varying(120),
        "unitPrice" numeric(10,2) NOT NULL,
        "quantity" integer NOT NULL,
        "lineTotal" numeric(10,2) NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_order_items_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_order_items_order" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_order_items_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_order_items_variant" FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "payments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "orderId" uuid NOT NULL,
        "provider" "payment_provider_enum" NOT NULL,
        "providerPaymentId" character varying(128),
        "amount" numeric(10,2) NOT NULL,
        "currency" character varying(3) NOT NULL,
        "status" "payment_status_enum" NOT NULL DEFAULT 'PENDING',
        "metadata" jsonb,
        "paidAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_payments_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_payments_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_payments_order" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "media" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "fileName" character varying(255) NOT NULL,
        "originalName" character varying(255) NOT NULL,
        "mimeType" character varying(100) NOT NULL,
        "size" integer NOT NULL,
        "url" character varying(500) NOT NULL,
        "altText" character varying(255),
        "uploadedBy" uuid NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_media_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_media_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "media"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "payments"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "order_items"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "orders"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_customers_bakery_phone"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_customers_bakery_email"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "customers"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "product_variants"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "products"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "categories"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "bakery_settings"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "bakeries"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "delivery_type_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "order_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "payment_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "payment_provider_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "user_role_enum"`);
    }
}
exports.InitialSchema1715600000000 = InitialSchema1715600000000;
