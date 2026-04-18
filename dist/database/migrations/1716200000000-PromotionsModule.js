"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromotionsModule1716200000000 = void 0;
class PromotionsModule1716200000000 {
    constructor() {
        this.name = 'PromotionsModule1716200000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TYPE "promotion_type_enum" AS ENUM (
        'PERCENTAGE',
        'FIXED',
        'SHIPPING'
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "promotions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "name" character varying(160) NOT NULL,
        "code" character varying(40) NOT NULL,
        "type" "promotion_type_enum" NOT NULL,
        "value" numeric(10,2) NOT NULL,
        "active" boolean NOT NULL DEFAULT true,
        "startsAt" TIMESTAMPTZ NOT NULL,
        "endsAt" TIMESTAMPTZ NOT NULL,
        "channels" text[] NOT NULL DEFAULT '{}',
        "usageCount" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_promotions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_promotions_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_promotions_bakery_code"
      ON "promotions" ("bakeryId", "code")
      WHERE "deletedAt" IS NULL
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_promotions_bakery_active"
      ON "promotions" ("bakeryId", "active")
    `);
        await queryRunner.query(`
      CREATE INDEX "IDX_promotions_bakery_schedule"
      ON "promotions" ("bakeryId", "startsAt", "endsAt")
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_promotions_bakery_schedule"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_promotions_bakery_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_promotions_bakery_code"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "promotions"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "promotion_type_enum"`);
    }
}
exports.PromotionsModule1716200000000 = PromotionsModule1716200000000;
