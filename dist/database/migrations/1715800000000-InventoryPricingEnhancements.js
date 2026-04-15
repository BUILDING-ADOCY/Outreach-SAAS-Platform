"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryPricingEnhancements1715800000000 = void 0;
class InventoryPricingEnhancements1715800000000 {
    constructor() {
        this.name = 'InventoryPricingEnhancements1715800000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TYPE "inventory_movement_type_enum" AS ENUM (
        'INITIAL_STOCK',
        'RESTOCK',
        'MANUAL_ADJUSTMENT',
        'SALE',
        'ORDER_CANCELLATION',
        'WASTE',
        'RETURN'
      )
    `);
        await queryRunner.query(`
      ALTER TABLE "products"
      ADD COLUMN "costPrice" numeric(10,2),
      ADD COLUMN "isPublished" boolean NOT NULL DEFAULT true,
      ADD COLUMN "trackInventory" boolean NOT NULL DEFAULT true,
      ADD COLUMN "stockQuantity" integer NOT NULL DEFAULT 0,
      ADD COLUMN "lowStockThreshold" integer NOT NULL DEFAULT 0
    `);
        await queryRunner.query(`
      ALTER TABLE "product_variants"
      ADD COLUMN "compareAtPrice" numeric(10,2),
      ADD COLUMN "costPrice" numeric(10,2),
      ADD COLUMN "isAvailable" boolean NOT NULL DEFAULT true,
      ADD COLUMN "trackInventory" boolean NOT NULL DEFAULT true,
      ADD COLUMN "lowStockThreshold" integer NOT NULL DEFAULT 0
    `);
        await queryRunner.query(`
      CREATE TABLE "inventory_movements" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productVariantId" uuid,
        "type" "inventory_movement_type_enum" NOT NULL,
        "quantityChange" integer NOT NULL,
        "quantityBefore" integer NOT NULL,
        "quantityAfter" integer NOT NULL,
        "unitCost" numeric(10,2),
        "reason" character varying(255),
        "reference" character varying(120),
        "performedBy" uuid,
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_movements_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_movements_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_movements_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_movements_variant" FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_movements_bakery_product_createdAt"
      ON "inventory_movements" ("bakeryId", "productId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_inventory_movements_bakery_variant_createdAt"
      ON "inventory_movements" ("bakeryId", "productVariantId", "createdAt")
    `);
        await queryRunner.query(`
      INSERT INTO "inventory_movements" (
        "bakeryId",
        "productId",
        "productVariantId",
        "type",
        "quantityChange",
        "quantityBefore",
        "quantityAfter",
        "unitCost",
        "reason",
        "reference"
      )
      SELECT
        p."bakeryId",
        pv."productId",
        pv."id",
        'INITIAL_STOCK'::"inventory_movement_type_enum",
        pv."stockQuantity",
        0,
        pv."stockQuantity",
        p."costPrice",
        'Backfilled from existing variant stock',
        'migration:1715800000000'
      FROM "product_variants" pv
      INNER JOIN "products" p
        ON p."id" = pv."productId"
      WHERE pv."deletedAt" IS NULL
        AND pv."stockQuantity" > 0
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_movements_bakery_variant_createdAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_inventory_movements_bakery_product_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "inventory_movements"`);
        await queryRunner.query(`
      ALTER TABLE "product_variants"
      DROP COLUMN IF EXISTS "lowStockThreshold",
      DROP COLUMN IF EXISTS "trackInventory",
      DROP COLUMN IF EXISTS "isAvailable",
      DROP COLUMN IF EXISTS "costPrice",
      DROP COLUMN IF EXISTS "compareAtPrice"
    `);
        await queryRunner.query(`
      ALTER TABLE "products"
      DROP COLUMN IF EXISTS "lowStockThreshold",
      DROP COLUMN IF EXISTS "stockQuantity",
      DROP COLUMN IF EXISTS "trackInventory",
      DROP COLUMN IF EXISTS "isPublished",
      DROP COLUMN IF EXISTS "costPrice"
    `);
        await queryRunner.query(`DROP TYPE IF EXISTS "inventory_movement_type_enum"`);
    }
}
exports.InventoryPricingEnhancements1715800000000 = InventoryPricingEnhancements1715800000000;
