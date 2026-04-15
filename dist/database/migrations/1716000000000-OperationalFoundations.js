"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OperationalFoundations1716000000000 = void 0;
class OperationalFoundations1716000000000 {
    constructor() {
        this.name = 'OperationalFoundations1716000000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "audit_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid,
        "actorIdentityUserId" character varying(64),
        "actorEmail" character varying(160),
        "action" character varying(120) NOT NULL,
        "entityType" character varying(120),
        "entityId" character varying(120),
        "correlationId" character varying(120),
        "ipAddress" character varying(64),
        "userAgent" character varying(255),
        "beforeSnapshot" jsonb,
        "afterSnapshot" jsonb,
        "metadata" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id")
      )
    `);
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_audit_logs_bakery_createdAt"
      ON "audit_logs" ("bakeryId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_audit_logs_correlationId"
      ON "audit_logs" ("correlationId")
    `);
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_audit_logs_actor_createdAt"
      ON "audit_logs" ("actorIdentityUserId", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "idempotency_keys" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid,
        "actorIdentityUserId" character varying(64),
        "scope" character varying(120) NOT NULL,
        "idempotencyKey" character varying(120) NOT NULL,
        "requestHash" character varying(128) NOT NULL,
        "requestMethod" character varying(10) NOT NULL,
        "requestPath" character varying(255) NOT NULL,
        "status" character varying(16) NOT NULL,
        "responseStatusCode" integer,
        "responseBody" jsonb,
        "errorBody" jsonb,
        "completedAt" TIMESTAMPTZ,
        "expiresAt" TIMESTAMPTZ NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_idempotency_keys_id" PRIMARY KEY ("id")
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_idempotency_scope_key"
      ON "idempotency_keys" ("scope", "idempotencyKey")
    `);
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_idempotency_expiresAt"
      ON "idempotency_keys" ("expiresAt")
    `);
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "payment_webhook_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "provider" "payment_provider_enum" NOT NULL,
        "externalEventId" character varying(128) NOT NULL,
        "eventType" character varying(160) NOT NULL,
        "bakeryId" uuid,
        "paymentId" uuid,
        "signatureVerified" boolean NOT NULL DEFAULT false,
        "processingStatus" character varying(16) NOT NULL,
        "errorMessage" character varying(255),
        "correlationId" character varying(120),
        "payload" jsonb NOT NULL,
        "processedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_payment_webhook_events_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_payment_webhook_events_payment"
          FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE SET NULL
      )
    `);
        await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_payment_webhook_provider_event"
      ON "payment_webhook_events" ("provider", "externalEventId")
    `);
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_payment_webhook_status_createdAt"
      ON "payment_webhook_events" ("processingStatus", "createdAt")
    `);
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "refunds" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "bakeryId" uuid NOT NULL,
        "orderId" uuid NOT NULL,
        "paymentId" uuid NOT NULL,
        "provider" "payment_provider_enum" NOT NULL,
        "providerRefundId" character varying(128),
        "amount" numeric(10,2) NOT NULL,
        "currency" character varying(3) NOT NULL,
        "reason" character varying(255),
        "metadata" jsonb,
        "refundedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_refunds_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_refunds_bakery"
          FOREIGN KEY ("bakeryId") REFERENCES "bakeries"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_refunds_order"
          FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_refunds_payment"
          FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE CASCADE
      )
    `);
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_refunds_bakery_createdAt"
      ON "refunds" ("bakeryId", "createdAt")
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_refunds_bakery_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "refunds"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payment_webhook_status_createdAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payment_webhook_provider_event"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "payment_webhook_events"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_idempotency_expiresAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_idempotency_scope_key"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "idempotency_keys"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_actor_createdAt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_correlationId"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_bakery_createdAt"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    }
}
exports.OperationalFoundations1716000000000 = OperationalFoundations1716000000000;
