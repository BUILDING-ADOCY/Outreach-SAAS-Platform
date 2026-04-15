# ADR 0002: Foundation Hardening For Commerce Correctness

## Status

- Accepted

## Context

BakeStack already runs as a modular monolith and delegates staff identity to the security service, but the commerce core still lacks several production safety mechanisms:

- durable audit logs
- write idempotency
- replay-safe webhook processing
- queue-backed side effects
- metrics and trace hooks

These gaps create correctness and operational risks that are larger than the cost of adding a few focused platform modules.

## Decision

The backend will remain a modular monolith for core commerce domains while adding the following cross-cutting platform modules:

- `audit`: immutable DB-backed audit trail
- `idempotency`: DB-backed request deduplication for create/refund/webhook flows
- `queue`: BullMQ-backed async job execution with DLQ support
- `observability`: Prometheus metrics and OpenTelemetry API hooks

These modules are additive and are integrated into existing order, payment, inventory, and notification flows.

## Consequences

### Positive

- duplicate order and payment creation is materially reduced
- admin and financial actions become reviewable after the fact
- webhook retries and replays become safe to process
- side effects move off the request path
- metrics and traces can be exported without rewriting domain services

### Tradeoffs

- more schema complexity
- more infrastructure dependencies on Redis and queue workers
- slightly more controller and service plumbing on critical write paths

## Why Not Microservices Now

The catalogue, pricing, inventory, checkout, and order flows still share transactional boundaries and should remain together until invariants are more mature. Queue-backed async edges provide most of the needed operational separation without forcing distributed consistency problems into the core.
