"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeSchemaAlignment1716100000000 = void 0;
class RuntimeSchemaAlignment1716100000000 {
    constructor() {
        this.name = 'RuntimeSchemaAlignment1716100000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TABLE "locations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "name" character varying(160) NOT NULL,
        "slug" character varying(180) NOT NULL,
        "addressLine1" character varying(255),
        "addressLine2" character varying(255),
        "city" character varying(120),
        "state" character varying(120),
        "country" character varying(120),
        "postalCode" character varying(20),
        "phone" character varying(32),
        "timezone" character varying(64),
        "isDefault" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_locations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_locations_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_locations_bakery_slug"
      ON "locations" ("bakeryId", "slug")
    `);
        await queryRunner.query(`
      INSERT INTO "locations" (
        "bakeryId",
        "name",
        "slug",
        "addressLine1",
        "city",
        "state",
        "country",
        "postalCode",
        "phone",
        "timezone",
        "isDefault",
        "isActive"
      )
      SELECT
        b."id",
        'Primary Location',
        CONCAT(
          COALESCE(NULLIF(b."slug", ''), LEFT(b."id"::text, 8)),
          '-primary'
        ),
        b."address",
        b."city",
        b."state",
        b."country",
        b."postalCode",
        b."phone",
        'UTC',
        true,
        true
      FROM "bakeries" b
      WHERE NOT EXISTS (
        SELECT 1
        FROM "locations" l
        WHERE l."bakeryId" = b."id"
          AND l."isDefault" = true
          AND l."deletedAt" IS NULL
      )
    `);
        await queryRunner.query(`
      ALTER TABLE "orders"
      ADD COLUMN "locationId" uuid
    `);
        await queryRunner.query(`
      UPDATE "orders" o
      SET "locationId" = l."id"
      FROM "locations" l
      WHERE o."bakeryId" = l."bakeryId"
        AND l."isDefault" = true
        AND o."locationId" IS NULL
    `);
        await queryRunner.query(`
      ALTER TABLE "orders"
      ALTER COLUMN "locationId" SET NOT NULL
    `);
        await queryRunner.query(`
      ALTER TABLE "orders"
      ADD CONSTRAINT "FK_orders_location"
      FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE RESTRICT
    `);
        await queryRunner.query(`
      ALTER TABLE "inventory_movements"
      ADD COLUMN "locationId" uuid
    `);
        await queryRunner.query(`
      ALTER TABLE "inventory_movements"
      ADD CONSTRAINT "FK_inventory_movements_location"
      FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE SET NULL
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_movements_location_createdAt"
      ON "inventory_movements" ("locationId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_stocks" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "locationId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productVariantId" uuid,
        "trackInventory" boolean NOT NULL DEFAULT true,
        "stockQuantity" integer NOT NULL DEFAULT 0,
        "lowStockThreshold" integer NOT NULL DEFAULT 0,
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_stocks_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_stocks_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_stocks_product"
          FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_stocks_variant"
          FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_stocks_location_product"
      ON "inventory_stocks" ("locationId", "productId")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_stocks_location_variant"
      ON "inventory_stocks" ("locationId", "productVariantId")
    `);
        await queryRunner.query(`
      CREATE TABLE "product_location_availability" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "productId" uuid NOT NULL,
        "locationId" uuid NOT NULL,
        "isAvailable" boolean NOT NULL DEFAULT true,
        "isPublished" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_product_location_availability_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_product_location_availability_product"
          FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_product_location_availability_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_product_location_availability_product_location"
      ON "product_location_availability" ("productId", "locationId")
    `);
        await queryRunner.query(`
      CREATE TYPE "order_event_type_enum" AS ENUM (
        'CREATED',
        'STATUS_UPDATED',
        'CANCELLED',
        'REFUNDED',
        'PAYMENT_VERIFIED'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "order_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "orderId" uuid NOT NULL,
        "type" "order_event_type_enum" NOT NULL,
        "actorIdentityUserId" character varying(120),
        "correlationId" character varying(120),
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_order_events_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_order_events_order"
          FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_order_events_order_createdAt"
      ON "order_events" ("orderId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TYPE "cart_status_enum" AS ENUM (
        'ACTIVE',
        'CONVERTED',
        'ABANDONED'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "carts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "locationId" uuid NOT NULL,
        "customerId" uuid,
        "cartToken" character varying(64) NOT NULL,
        "status" "cart_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "currency" character varying(3) NOT NULL DEFAULT 'USD',
        "subtotal" numeric(10,2) NOT NULL DEFAULT 0,
        "taxAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "deliveryFee" numeric(10,2) NOT NULL DEFAULT 0,
        "discountAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "totalAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "expiresAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_carts_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_carts_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_carts_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_carts_customer"
          FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_carts_bakery_cartToken"
      ON "carts" ("bakeryId", "cartToken")
    `);
        await queryRunner.query(`
      CREATE TABLE "cart_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "cartId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productVariantId" uuid,
        "productNameSnapshot" character varying(160) NOT NULL,
        "variantNameSnapshot" character varying(160),
        "unitPrice" numeric(10,2) NOT NULL,
        "quantity" integer NOT NULL,
        "lineTotal" numeric(10,2) NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_cart_items_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_cart_items_cart"
          FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "checkout_status_enum" AS ENUM (
        'PENDING',
        'COMPLETED',
        'EXPIRED'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "checkout_sessions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "cartId" uuid NOT NULL,
        "status" "checkout_status_enum" NOT NULL DEFAULT 'PENDING',
        "currency" character varying(3) NOT NULL DEFAULT 'USD',
        "subtotal" numeric(10,2) NOT NULL DEFAULT 0,
        "taxAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "deliveryFee" numeric(10,2) NOT NULL DEFAULT 0,
        "discountAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "totalAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "customerSnapshot" jsonb,
        "deliveryType" character varying(24),
        "notes" text,
        "orderId" uuid,
        "expiresAt" TIMESTAMPTZ NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_checkout_sessions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_checkout_sessions_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_checkout_sessions_cart"
          FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_checkout_sessions_bakery_cart"
      ON "checkout_sessions" ("bakeryId", "cartId")
    `);
        await queryRunner.query(`
      CREATE TYPE "domain_event_status_enum" AS ENUM (
        'PENDING',
        'PUBLISHED',
        'FAILED'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "domain_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid,
        "eventName" character varying(160) NOT NULL,
        "payload" jsonb NOT NULL,
        "status" "domain_event_status_enum" NOT NULL DEFAULT 'PENDING',
        "attempts" integer NOT NULL DEFAULT 0,
        "lastError" character varying(255),
        "publishedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_domain_events_id" PRIMARY KEY ("id")
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_domain_events_status_createdAt"
      ON "domain_events" ("status", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TYPE "pos_provider_enum" AS ENUM (
        'GENERIC',
        'TOAST',
        'SQUARE',
        'CLOVER'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "pos_connection_status_enum" AS ENUM (
        'ACTIVE',
        'DISABLED',
        'ERROR'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "pos_connections" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "provider" "pos_provider_enum" NOT NULL,
        "displayName" character varying(160) NOT NULL,
        "status" "pos_connection_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "credentials" jsonb,
        "scopes" character varying(255),
        "lastSyncedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_pos_connections_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_pos_connections_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_pos_connections_bakery_provider"
      ON "pos_connections" ("bakeryId", "provider")
    `);
        await queryRunner.query(`
      CREATE TYPE "external_mapping_entity_enum" AS ENUM (
        'PRODUCT',
        'PRODUCT_VARIANT',
        'CUSTOMER',
        'ORDER',
        'LOCATION',
        'INVENTORY_ITEM'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "external_mappings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "connectionId" uuid NOT NULL,
        "entityType" "external_mapping_entity_enum" NOT NULL,
        "entityId" uuid NOT NULL,
        "externalId" character varying(160) NOT NULL,
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_external_mappings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_external_mappings_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_external_mappings_connection"
          FOREIGN KEY ("connectionId") REFERENCES "pos_connections"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_external_mappings_entity"
      ON "external_mappings" ("bakeryId", "connectionId", "entityType", "entityId")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_external_mappings_externalId"
      ON "external_mappings" ("bakeryId", "connectionId", "externalId")
    `);
        await queryRunner.query(`
      CREATE TYPE "sync_job_status_enum" AS ENUM (
        'PENDING',
        'RUNNING',
        'SUCCEEDED',
        'FAILED'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "sync_jobs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "connectionId" uuid NOT NULL,
        "jobType" character varying(120) NOT NULL,
        "status" "sync_job_status_enum" NOT NULL DEFAULT 'PENDING',
        "attempts" integer NOT NULL DEFAULT 0,
        "lastError" character varying(255),
        "payload" jsonb,
        "startedAt" TIMESTAMPTZ,
        "completedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sync_jobs_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sync_jobs_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_sync_jobs_connection"
          FOREIGN KEY ("connectionId") REFERENCES "pos_connections"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_sync_jobs_bakery_connection_status"
      ON "sync_jobs" ("bakeryId", "connectionId", "status")
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX "public"."IDX_sync_jobs_bakery_connection_status"`);
        await queryRunner.query(`DROP TABLE "sync_jobs"`);
        await queryRunner.query(`DROP TYPE "sync_job_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_external_mappings_externalId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_external_mappings_entity"`);
        await queryRunner.query(`DROP TABLE "external_mappings"`);
        await queryRunner.query(`DROP TYPE "external_mapping_entity_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_pos_connections_bakery_provider"`);
        await queryRunner.query(`DROP TABLE "pos_connections"`);
        await queryRunner.query(`DROP TYPE "pos_connection_status_enum"`);
        await queryRunner.query(`DROP TYPE "pos_provider_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_domain_events_status_createdAt"`);
        await queryRunner.query(`DROP TABLE "domain_events"`);
        await queryRunner.query(`DROP TYPE "domain_event_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_checkout_sessions_bakery_cart"`);
        await queryRunner.query(`DROP TABLE "checkout_sessions"`);
        await queryRunner.query(`DROP TYPE "checkout_status_enum"`);
        await queryRunner.query(`DROP TABLE "cart_items"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_carts_bakery_cartToken"`);
        await queryRunner.query(`DROP TABLE "carts"`);
        await queryRunner.query(`DROP TYPE "cart_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_order_events_order_createdAt"`);
        await queryRunner.query(`DROP TABLE "order_events"`);
        await queryRunner.query(`DROP TYPE "order_event_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_product_location_availability_product_location"`);
        await queryRunner.query(`DROP TABLE "product_location_availability"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_inventory_stocks_location_variant"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_inventory_stocks_location_product"`);
        await queryRunner.query(`DROP TABLE "inventory_stocks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_inventory_movements_location_createdAt"`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP CONSTRAINT "FK_inventory_movements_location"`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP COLUMN "locationId"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_location"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "locationId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_locations_bakery_slug"`);
        await queryRunner.query(`DROP TABLE "locations"`);
    }
}
exports.RuntimeSchemaAlignment1716100000000 = RuntimeSchemaAlignment1716100000000;
