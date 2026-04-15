"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddOutreachModule1715700000000 = void 0;
class AddOutreachModule1715700000000 {
    constructor() {
        this.name = 'AddOutreachModule1715700000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE TYPE "digital_presence_status_enum" AS ENUM ('NO_WEBSITE', 'SOCIAL_ONLY', 'DIRECTORY_ONLY', 'OUTDATED_SITE', 'BASIC_SITE', 'MODERN_SITE')`);
        await queryRunner.query(`CREATE TYPE "lead_status_enum" AS ENUM ('NEW', 'RESEARCHING', 'CONTACTED', 'REPLIED', 'QUALIFIED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST')`);
        await queryRunner.query(`CREATE TYPE "lead_source_enum" AS ENUM ('MANUAL', 'GOOGLE_MAPS', 'INSTAGRAM', 'DIRECTORY', 'REFERRAL', 'WALK_IN', 'OTHER')`);
        await queryRunner.query(`CREATE TYPE "lead_priority_enum" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT')`);
        await queryRunner.query(`CREATE TYPE "lead_proposal_status_enum" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED')`);
        await queryRunner.query(`CREATE TYPE "lead_activity_type_enum" AS ENUM ('NOTE', 'CALL', 'WHATSAPP', 'EMAIL', 'MEETING', 'FOLLOW_UP', 'PROPOSAL_SENT')`);
        await queryRunner.query(`CREATE TYPE "lead_package_tier_enum" AS ENUM ('STARTER', 'GROWTH', 'PREMIUM')`);
        await queryRunner.query(`
      CREATE TABLE "outreach_leads" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "bakeryName" character varying(160) NOT NULL,
        "contactName" character varying(120),
        "email" character varying(160),
        "phone" character varying(32),
        "websiteUrl" character varying(255),
        "socialLinks" jsonb,
        "city" character varying(100),
        "state" character varying(100),
        "country" character varying(100),
        "digitalStatus" "digital_presence_status_enum" NOT NULL DEFAULT 'NO_WEBSITE',
        "status" "lead_status_enum" NOT NULL DEFAULT 'NEW',
        "source" "lead_source_enum" NOT NULL DEFAULT 'MANUAL',
        "priority" "lead_priority_enum" NOT NULL DEFAULT 'MEDIUM',
        "assignedRep" character varying(120),
        "websiteAuditSummary" text,
        "opportunityScore" integer NOT NULL DEFAULT 0,
        "tags" text,
        "proposalStatus" "lead_proposal_status_enum",
        "lastContactedAt" TIMESTAMPTZ,
        "lastActivityAt" TIMESTAMPTZ,
        "nextFollowUpAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_outreach_leads_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_outreach_leads_bakery" FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`CREATE INDEX "IDX_outreach_leads_bakery_status" ON "outreach_leads" ("bakeryId", "status")`);
        await queryRunner.query(`CREATE INDEX "IDX_outreach_leads_bakery_priority" ON "outreach_leads" ("bakeryId", "priority")`);
        await queryRunner.query(`
      CREATE TABLE "outreach_lead_activities" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "leadId" uuid NOT NULL,
        "type" "lead_activity_type_enum" NOT NULL,
        "summary" character varying(180) NOT NULL,
        "details" text,
        "createdByUserId" uuid,
        "createdByName" character varying(120),
        "occurredAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_outreach_lead_activities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_outreach_lead_activities_lead" FOREIGN KEY ("leadId") REFERENCES "outreach_leads"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE TABLE "outreach_lead_proposals" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "leadId" uuid NOT NULL,
        "packageTier" "lead_package_tier_enum" NOT NULL,
        "status" "lead_proposal_status_enum" NOT NULL DEFAULT 'DRAFT',
        "price" numeric(10,2),
        "summary" text,
        "sentAt" TIMESTAMPTZ,
        "respondedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMPTZ,
        CONSTRAINT "PK_outreach_lead_proposals_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_outreach_lead_proposals_lead" FOREIGN KEY ("leadId") REFERENCES "outreach_leads"("id") ON DELETE CASCADE
      )
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "outreach_lead_proposals"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "outreach_lead_activities"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_outreach_leads_bakery_priority"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_outreach_leads_bakery_status"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "outreach_leads"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "lead_package_tier_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "lead_activity_type_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "lead_proposal_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "lead_priority_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "lead_source_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "lead_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "digital_presence_status_enum"`);
    }
}
exports.AddOutreachModule1715700000000 = AddOutreachModule1715700000000;
