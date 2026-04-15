# Microservices Roadmap

This folder is an extraction staging area for Bakestake. The current backend remains the production runtime and source of truth for bakery operations.

## What stays in the monolith now

- Bakery profile and settings
- Catalog and inventory
- Orders and checkout orchestration
- Payments orchestration and reconciliation
- Customers
- Storefront publishing state
- Outreach workflows

These domains still share the same transaction boundaries, database tables, and request lifecycle. Extracting them now would add failure modes faster than it would add value.

## Recommended extraction order

1. `worker-service`
2. `notification-service`
3. `email-service`
4. `analytics-service`
5. `billing-service`

## Recommended contracts

- Publish versioned events from the monolith using the shared kernel envelope.
- Keep service-to-service payloads explicit and additive.
- Avoid direct database access from extracted services back into the monolith database.
- Prefer async event publication for analytics, notifications, and background work.
- Keep synchronous HTTP only for gateway-facing contracts that need immediate responses.

## Directory layout

- `gateway-contracts`: versioned HTTP contracts for future API gateway and internal edge services
- `shared-kernel`: shared event envelope, canonical event names, extraction manifests
- `notification-service`: domain notifications and template orchestration
- `analytics-service`: reporting projections and KPI materialization
- `email-service`: delivery-provider abstraction and email sending
- `billing-service`: billing accounts, invoices, and subscription concerns
- `worker-service`: background jobs, retries, and async process orchestration
