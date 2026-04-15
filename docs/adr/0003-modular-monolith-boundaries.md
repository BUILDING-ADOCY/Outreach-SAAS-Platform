# ADR 0003: Keep Commerce Core as a Modular Monolith

## Status

Accepted

## Context

Bakestake must preserve transactional correctness across catalogue, inventory, orders, and payments. The codebase also needs a clean path to future extraction for async and peripheral workloads.

## Decision

Keep the commerce write path in a modular monolith and isolate future extraction candidates through explicit module and contract boundaries:

- `identity-client` for external auth and verification
- `QueueModule` for async execution and DLQ handling
- `/microservices` for future service contracts and responsibilities

## Consequences

- Strong consistency remains simple for core commerce flows.
- Future extraction can happen service-by-service without rewriting controller contracts first.
- The team avoids premature distributed failure modes while still documenting approved extraction seams.
