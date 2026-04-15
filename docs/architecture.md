# Architecture

## Runtime shape

Bakestake remains a modular monolith. The core domains that still require strong transactional consistency stay in one NestJS process backed by PostgreSQL and Redis:

- bakery profile and settings
- catalog and menu publishing
- inventory and stock ledger
- customers
- orders
- payments and refunds
- outreach and lead workflows

Identity, sessions, invites, verification, and security audit stay outside this repository and are delegated to `bakestake-identity` over internal REST contracts.

## Bootstrap flow

1. `ConfigModule` loads `.env*` files and validates all required variables.
2. `TypeOrmModule` initializes the PostgreSQL connection with retries and pooled settings.
3. `RedisModule` creates the shared Redis client used for cache, rate limiting, and queues.
4. `CorrelationIdMiddleware` attaches `x-correlation-id` to every request.
5. Global validation, exception mapping, logging, response transformation, and metrics interceptors are applied.
6. Swagger is exposed under `/api/docs` when enabled.

## High-risk foundations now implemented

- Delegated auth validation through `JwtAuthGuard`
- Tenant isolation through `BakeryGuard` plus bakery-scoped service queries
- DB-backed idempotency records for write-heavy endpoints
- Immutable audit records for sensitive business actions
- Inventory movement ledger for manual adjustments and order-driven stock changes
- Stripe-style webhook signature verification and replay protection
- BullMQ queue abstraction with dead-letter queue support
- Prometheus-compatible metrics plus OpenTelemetry API trace hooks

## Async edge boundaries

Async work is intentionally limited to edge concerns:

- notification dispatch
- future analytics projections
- future POS reconciliation jobs
- future payment reconciliation and webhook retries

Those workloads are already isolated behind `QueueModule`, `NotificationWorkerService`, and the `/microservices` contract folder so they can be extracted later without splitting the commerce write path prematurely.
