"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityDelegationIntegration1715900000000 = void 0;
class IdentityDelegationIntegration1715900000000 {
    constructor() {
        this.name = 'IdentityDelegationIntegration1715900000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      ALTER TABLE "bakeries"
      ADD COLUMN IF NOT EXISTS "identityOrganizationId" character varying(64),
      ADD COLUMN IF NOT EXISTS "isPublished" boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "acceptedTermsAt" TIMESTAMPTZ
    `);
        await queryRunner.query(`
      ALTER TABLE "bakery_settings"
      ADD COLUMN IF NOT EXISTS "paymentAccountConfiguredAt" TIMESTAMPTZ
    `);
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "bakery_identity_members" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "identityOrganizationId" character varying(64) NOT NULL,
        "identityUserId" character varying(64) NOT NULL,
        "email" character varying(160) NOT NULL,
        "role" character varying(64) NOT NULL,
        "invitedByIdentityUserId" character varying(64),
        "lastSyncedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bakery_identity_members_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bakery_identity_members_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_bakery_identity_members_bakery_user"
      ON "bakery_identity_members" ("bakeryId", "identityUserId")
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_bakeries_identity_organization"
      ON "bakeries" ("identityOrganizationId")
      WHERE "identityOrganizationId" IS NOT NULL
    `);
        await queryRunner.query(`
      ALTER TABLE "media"
      ALTER COLUMN "uploadedBy" TYPE character varying(64)
      USING "uploadedBy"::text
    `);
        await queryRunner.query(`
      ALTER TABLE "inventory_movements"
      ALTER COLUMN "performedBy" TYPE character varying(64)
      USING "performedBy"::text
    `);
        await queryRunner.query(`
      ALTER TABLE "outreach_lead_activities"
      ALTER COLUMN "createdByUserId" TYPE character varying(64)
      USING "createdByUserId"::text
    `);
        await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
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
      ALTER TABLE "outreach_lead_activities"
      ALTER COLUMN "createdByUserId" TYPE uuid
      USING NULLIF("createdByUserId", '')::uuid
    `);
        await queryRunner.query(`
      ALTER TABLE "inventory_movements"
      ALTER COLUMN "performedBy" TYPE uuid
      USING NULLIF("performedBy", '')::uuid
    `);
        await queryRunner.query(`
      ALTER TABLE "media"
      ALTER COLUMN "uploadedBy" TYPE uuid
      USING NULLIF("uploadedBy", '')::uuid
    `);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bakeries_identity_organization"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bakery_identity_members_bakery_user"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "bakery_identity_members"`);
        await queryRunner.query(`
      ALTER TABLE "bakery_settings"
      DROP COLUMN IF EXISTS "paymentAccountConfiguredAt"
    `);
        await queryRunner.query(`
      ALTER TABLE "bakeries"
      DROP COLUMN IF EXISTS "acceptedTermsAt",
      DROP COLUMN IF EXISTS "isPublished",
      DROP COLUMN IF EXISTS "identityOrganizationId"
    `);
    }
}
exports.IdentityDelegationIntegration1715900000000 = IdentityDelegationIntegration1715900000000;
