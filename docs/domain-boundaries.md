# Domain Boundaries

## Keep in the monolith now

These domains still share transaction boundaries and should not be split yet:

- `bakery`: tenant profile, settings, publish eligibility orchestration
- `menu`: categories, products, variants, inventory movements, storefront visibility
- `customer`: merchant-owned customer directory
- `order`: totals, stock checks, order lifecycle, cancellation and restock
- `payment`: payment intent orchestration, verification, refunds, webhook finality
- `outreach`: merchant operational workflows already coupled to bakery state

## Shared infrastructure modules

- `identity-client`: the only place allowed to call the identity service
- `audit`: immutable business audit log persistence
- `idempotency`: request deduplication storage and interception
- `observability`: metrics and trace wrappers
- `health`: liveness, readiness, and dependency reporting
- `infrastructure/queue`: BullMQ and dead-letter orchestration

## Future extraction candidates

Extract only after operational pressure justifies the additional failure modes:

1. `worker-service`
2. `notification-service`
3. `analytics-service`
4. `email-service`
5. `billing-service`

## Boundaries that are explicitly not allowed

- No direct HTTP calls to the identity service outside `identity-client`
- No direct mutation of stock without an `InventoryMovement`
- No auth/session state duplicated in this repository
- No external provider ids stored on unrelated business entities without an adapter or mapping layer
