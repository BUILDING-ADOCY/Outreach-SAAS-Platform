"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryIntelligencePlatform1716300000000 = void 0;
class InventoryIntelligencePlatform1716300000000 {
    constructor() {
        this.name = 'InventoryIntelligencePlatform1716300000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      ALTER TYPE "inventory_movement_type_enum"
      ADD VALUE IF NOT EXISTS 'TRANSFER_OUT'
    `);
        await queryRunner.query(`
      ALTER TYPE "inventory_movement_type_enum"
      ADD VALUE IF NOT EXISTS 'TRANSFER_IN'
    `);
        await queryRunner.query(`
      CREATE TYPE "inventory_upload_type_enum" AS ENUM (
        'INVENTORY_MASTER',
        'OPENING_STOCK',
        'STOCK_INWARD',
        'STOCK_TRANSFER',
        'STOCK_ADJUSTMENT',
        'PRODUCTION_CONSUMPTION',
        'FINISHED_GOODS_PRODUCTION',
        'WASTAGE_EXPIRY_REMOVAL',
        'SUPPLIER_ITEM_MAPPING',
        'REORDER_THRESHOLD_CONFIG'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "inventory_upload_status_enum" AS ENUM (
        'UPLOADED',
        'PARSING',
        'VALIDATED',
        'PARTIALLY_VALID',
        'FAILED',
        'COMMITTING',
        'COMMITTED'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "inventory_upload_row_status_enum" AS ENUM (
        'VALID',
        'INVALID',
        'WARNING'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "inventory_upload_error_severity_enum" AS ENUM (
        'ERROR',
        'WARNING'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "inventory_staging_transaction_status_enum" AS ENUM (
        'PENDING',
        'COMMITTED',
        'FAILED'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "notification_severity_enum" AS ENUM (
        'INFO',
        'WARNING',
        'CRITICAL'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "notification_channel_enum" AS ENUM (
        'IN_APP',
        'EMAIL'
      )
    `);
        await queryRunner.query(`
      CREATE TYPE "notification_delivery_status_enum" AS ENUM (
        'PENDING',
        'SENT',
        'FAILED',
        'SKIPPED'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_uploads" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "uploadedBy" character varying(120),
        "uploadType" "inventory_upload_type_enum",
        "status" "inventory_upload_status_enum" NOT NULL DEFAULT 'UPLOADED',
        "note" text,
        "parsingSummary" jsonb,
        "totalRows" integer NOT NULL DEFAULT 0,
        "validRows" integer NOT NULL DEFAULT 0,
        "invalidRows" integer NOT NULL DEFAULT 0,
        "warningRows" integer NOT NULL DEFAULT 0,
        "committedRows" integer NOT NULL DEFAULT 0,
        "lastError" character varying(255),
        "committedAt" TIMESTAMPTZ,
        "failedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_uploads_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_uploads_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_uploads_bakery_status_createdAt"
      ON "inventory_uploads" ("bakeryId", "status", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_upload_files" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "uploadId" uuid NOT NULL,
        "bakeryId" uuid NOT NULL,
        "originalName" character varying(255) NOT NULL,
        "storedFileName" character varying(255) NOT NULL,
        "mimeType" character varying(120) NOT NULL,
        "size" integer NOT NULL,
        "checksum" character varying(64) NOT NULL,
        "storagePath" text NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_upload_files_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_upload_files_upload"
          FOREIGN KEY ("uploadId") REFERENCES "inventory_uploads"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_files_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_upload_files_bakery_createdAt"
      ON "inventory_upload_files" ("bakeryId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_upload_rows" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "uploadId" uuid NOT NULL,
        "bakeryId" uuid NOT NULL,
        "rowNumber" integer NOT NULL,
        "status" "inventory_upload_row_status_enum" NOT NULL,
        "rawData" jsonb NOT NULL,
        "normalizedData" jsonb,
        "resolvedProductId" uuid,
        "resolvedProductVariantId" uuid,
        "resolvedLocationId" uuid,
        "resolvedTargetLocationId" uuid,
        "errorCount" integer NOT NULL DEFAULT 0,
        "warningCount" integer NOT NULL DEFAULT 0,
        "fingerprint" character varying(64),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_upload_rows_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_upload_rows_upload"
          FOREIGN KEY ("uploadId") REFERENCES "inventory_uploads"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_rows_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_rows_product"
          FOREIGN KEY ("resolvedProductId") REFERENCES "products"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_upload_rows_variant"
          FOREIGN KEY ("resolvedProductVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_upload_rows_location"
          FOREIGN KEY ("resolvedLocationId") REFERENCES "locations"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_upload_rows_target_location"
          FOREIGN KEY ("resolvedTargetLocationId") REFERENCES "locations"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_inventory_upload_rows_upload_rowNumber"
      ON "inventory_upload_rows" ("uploadId", "rowNumber")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_upload_rows_bakery_status"
      ON "inventory_upload_rows" ("bakeryId", "status")
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_upload_errors" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "uploadId" uuid NOT NULL,
        "bakeryId" uuid NOT NULL,
        "uploadRowId" uuid,
        "rowNumber" integer,
        "fieldName" character varying(80),
        "severity" "inventory_upload_error_severity_enum" NOT NULL,
        "code" character varying(120) NOT NULL,
        "message" character varying(255) NOT NULL,
        "details" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_upload_errors_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_upload_errors_upload"
          FOREIGN KEY ("uploadId") REFERENCES "inventory_uploads"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_errors_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_errors_row"
          FOREIGN KEY ("uploadRowId") REFERENCES "inventory_upload_rows"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_upload_errors_upload_severity_createdAt"
      ON "inventory_upload_errors" ("uploadId", "severity", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_upload_mappings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "uploadId" uuid NOT NULL,
        "bakeryId" uuid NOT NULL,
        "uploadRowId" uuid,
        "mappingType" character varying(60) NOT NULL,
        "sourceValue" character varying(255) NOT NULL,
        "resolvedEntityType" character varying(60),
        "resolvedEntityId" character varying(120),
        "strategy" character varying(80) NOT NULL,
        "confidence" numeric(5,2) NOT NULL DEFAULT 1,
        "isApplied" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_upload_mappings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_upload_mappings_upload"
          FOREIGN KEY ("uploadId") REFERENCES "inventory_uploads"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_mappings_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_upload_mappings_row"
          FOREIGN KEY ("uploadRowId") REFERENCES "inventory_upload_rows"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_upload_mappings_upload_type"
      ON "inventory_upload_mappings" ("uploadId", "mappingType")
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_staging_transactions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "uploadId" uuid NOT NULL,
        "uploadRowId" uuid NOT NULL,
        "bakeryId" uuid NOT NULL,
        "locationId" uuid,
        "targetLocationId" uuid,
        "productId" uuid,
        "productVariantId" uuid,
        "movementType" "inventory_movement_type_enum",
        "quantityChange" integer,
        "unitCost" numeric(10,2),
        "batchCode" character varying(120),
        "manufacturedAt" TIMESTAMPTZ,
        "expiresAt" TIMESTAMPTZ,
        "reference" character varying(120),
        "reason" character varying(255),
        "metadata" jsonb,
        "status" "inventory_staging_transaction_status_enum" NOT NULL DEFAULT 'PENDING',
        "committedMovementId" uuid,
        "committedAt" TIMESTAMPTZ,
        "failedAt" TIMESTAMPTZ,
        "failureReason" character varying(255),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_staging_transactions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_staging_transactions_upload"
          FOREIGN KEY ("uploadId") REFERENCES "inventory_uploads"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_staging_transactions_row"
          FOREIGN KEY ("uploadRowId") REFERENCES "inventory_upload_rows"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_staging_transactions_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_staging_transactions_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_staging_transactions_target_location"
          FOREIGN KEY ("targetLocationId") REFERENCES "locations"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_staging_transactions_product"
          FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_staging_transactions_variant"
          FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_inventory_staging_transactions_committed_movement"
          FOREIGN KEY ("committedMovementId") REFERENCES "inventory_movements"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_staging_transactions_upload_status"
      ON "inventory_staging_transactions" ("uploadId", "status")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_staging_transactions_bakery_location"
      ON "inventory_staging_transactions" ("bakeryId", "locationId")
    `);
        await queryRunner.query(`
      CREATE TABLE "stock_thresholds" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "locationId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productVariantId" uuid,
        "lowStockThreshold" integer NOT NULL DEFAULT 0,
        "reorderPoint" integer NOT NULL DEFAULT 0,
        "reorderQuantity" integer NOT NULL DEFAULT 0,
        "isEnabled" boolean NOT NULL DEFAULT true,
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_stock_thresholds_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_stock_thresholds_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_stock_thresholds_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_stock_thresholds_product"
          FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_stock_thresholds_variant"
          FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_stock_thresholds_bakery_location"
      ON "stock_thresholds" ("bakeryId", "locationId")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_stock_thresholds_location_product_variant"
      ON "stock_thresholds" ("locationId", "productId", "productVariantId")
    `);
        await queryRunner.query(`
      CREATE TABLE "stock_batches" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "locationId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productVariantId" uuid,
        "batchCode" character varying(120) NOT NULL,
        "quantityOnHand" integer NOT NULL DEFAULT 0,
        "quantityReserved" integer NOT NULL DEFAULT 0,
        "unitCost" numeric(10,2),
        "manufacturedAt" TIMESTAMPTZ,
        "expiresAt" TIMESTAMPTZ,
        "receivedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "sourceUploadId" uuid,
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_stock_batches_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_stock_batches_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_stock_batches_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_stock_batches_product"
          FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_stock_batches_variant"
          FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_stock_batches_source_upload"
          FOREIGN KEY ("sourceUploadId") REFERENCES "inventory_uploads"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_stock_batches_bakery_location_product_createdAt"
      ON "stock_batches" ("bakeryId", "locationId", "productId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_stock_batches_location_variant_expiresAt"
      ON "stock_batches" ("locationId", "productVariantId", "expiresAt")
    `);
        await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "locationId" uuid,
        "severity" "notification_severity_enum" NOT NULL DEFAULT 'INFO',
        "category" character varying(80) NOT NULL,
        "title" character varying(180) NOT NULL,
        "message" text NOT NULL,
        "entityType" character varying(80),
        "entityId" character varying(120),
        "audienceRoles" text[] NOT NULL DEFAULT '{}',
        "targetUserId" character varying(120),
        "isRead" boolean NOT NULL DEFAULT false,
        "readAt" TIMESTAMPTZ,
        "acknowledgedAt" TIMESTAMPTZ,
        "acknowledgedBy" character varying(120),
        "resolvedAt" TIMESTAMPTZ,
        "resolvedBy" character varying(120),
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_notifications_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_notifications_location"
          FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_notifications_bakery_createdAt"
      ON "notifications" ("bakeryId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_notifications_bakery_isRead_createdAt"
      ON "notifications" ("bakeryId", "isRead", "createdAt")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_notifications_bakery_severity_createdAt"
      ON "notifications" ("bakeryId", "severity", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE "notification_deliveries" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "notificationId" uuid NOT NULL,
        "bakeryId" uuid NOT NULL,
        "channel" "notification_channel_enum" NOT NULL,
        "recipient" character varying(160),
        "status" "notification_delivery_status_enum" NOT NULL DEFAULT 'PENDING',
        "errorMessage" character varying(255),
        "deliveredAt" TIMESTAMPTZ,
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notification_deliveries_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_notification_deliveries_notification"
          FOREIGN KEY ("notificationId") REFERENCES "notifications"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_notification_deliveries_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_notification_deliveries_bakery_channel_createdAt"
      ON "notification_deliveries" ("bakeryId", "channel", "createdAt")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_notification_deliveries_notification_channel"
      ON "notification_deliveries" ("notificationId", "channel")
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notification_deliveries_notification_channel"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notification_deliveries_bakery_channel_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "notification_deliveries"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifications_bakery_severity_createdAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifications_bakery_isRead_createdAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_notifications_bakery_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "notifications"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_stock_batches_location_variant_expiresAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_stock_batches_bakery_location_product_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "stock_batches"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_stock_thresholds_location_product_variant"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_stock_thresholds_bakery_location"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "stock_thresholds"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_staging_transactions_bakery_location"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_staging_transactions_upload_status"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_staging_transactions"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_upload_mappings_upload_type"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_upload_mappings"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_upload_errors_upload_severity_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_upload_errors"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_upload_rows_bakery_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_upload_rows_upload_rowNumber"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_upload_rows"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_upload_files_bakery_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_upload_files"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_uploads_bakery_status_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_uploads"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "notification_delivery_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "notification_channel_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "notification_severity_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "inventory_staging_transaction_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "inventory_upload_error_severity_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "inventory_upload_row_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "inventory_upload_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "inventory_upload_type_enum"`);
    }
}
exports.InventoryIntelligencePlatform1716300000000 = InventoryIntelligencePlatform1716300000000;
