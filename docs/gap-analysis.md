# BakeStack Backend Gap Analysis

## Audit Date

- 2026-04-12

## Current Architecture Summary

- Runtime: NestJS modular monolith with TypeORM and PostgreSQL
- Multi-tenancy: bakery-scoped entities and request guards exist
- Staff identity: delegated to the separate security service
- Commerce modules present: bakery, menu, inventory, customers, orders, payments, analytics, media, outreach
- Production baseline already present: env validation, health endpoints, structured response envelope, correlation IDs, Redis wiring, Swagger, Docker, production docs

## Critical Gaps Found

### Security and correctness gaps

- Audit logging is logger-based only and not persisted.
- Idempotency support is missing for order creation, payment creation, refunds, and webhooks.
- Payment webhook ingestion is missing replay-safe signature verification and durable event storage.
- Inventory uses a movement ledger, but admin adjustments and order-driven deductions do not emit persistent audit records.
- Notification side effects are executed inline instead of through a queue-backed worker.
- Queue/DLQ foundations do not exist yet for notifications, reconciliation, webhook backoff, or future POS sync.
- Observability lacks Prometheus metrics, queue metrics, webhook metrics, and trace integration hooks.

### Domain and platform gaps

- API versioning is not exposed as `/v1` aliases yet.
- There is no explicit cart or checkout session model.
- Inventory is product/variant scoped and not yet location-aware.
- POS connector abstractions, mapping tables, and reconciliation jobs are not implemented.
- Refunds mutate payment state but do not persist refund records.
- RBAC is role-based and delegated, but permission records are not modeled locally for audit/reporting.

### Operations gaps

- CI/CD workflows are absent.
- Terraform scaffolding is absent.
- Load-test scripts are absent.
- Runbooks and production readiness documentation are incomplete for observability, incidents, idempotency, and POS sync.

## Existing Strengths To Preserve

- The current delegated identity boundary is already cleaner than local auth ownership.
- Bakery scoping is enforced in most service queries and should remain the primary tenant boundary.
- Inventory already uses an immutable movement ledger shape, which is the correct foundation to harden rather than replace.
- The application is already runnable locally with UI + backend + security split, so changes should remain additive.

## Priority Order For This Hardening Pass

1. Persistent audit logging
2. DB-backed idempotency for high-risk writes
3. Replay-safe payment webhook ingestion
4. Queue/DLQ foundation for async side effects
5. Metrics and tracing hooks
6. Additional tests, CI, infra scaffolding, and operational docs

## Explicit Non-Goals For This Pass

- Full microservice extraction of the commerce core
- Bidirectional POS writes
- Breaking route changes that would invalidate the current UI
- Replacing the delegated security service with local auth
