# POS Sync

## Current state

POS extraction is planned, not active. The backend keeps the commerce source of truth for online catalogue, inventory, orders, and payments.

## Approved direction

- Read-only sync first
- Explicit mapping tables before any bidirectional write path
- Reconciliation jobs and dead-letter handling before allowing authoritative sync back into core entities

## What is already prepared

- `/microservices` staging area for worker, analytics, notification, billing, and email extraction
- Queue and dead-letter foundation in the monolith
- Correlation ids and audit logging that can be carried into future connectors

## What is intentionally not implemented yet

- direct POS writes into inventory
- bidirectional order sync
- connector-specific truth override rules

Those need explicit business policy and reconciliation UX before they are safe.
