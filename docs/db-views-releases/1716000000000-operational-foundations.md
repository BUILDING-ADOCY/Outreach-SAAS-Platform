# DB Views Compatibility Release: 1716000000000-operational-foundations

## Summary

This is the baseline compatibility release for the backend schema contract published from the BakeStack backend. It captures the operational foundation tables now consumed by the DB views repository, including locations, inventory projections, order timelines, payments, refunds, and POS mapping state.

## Impacted Views

- storefront catalogue and location availability views
- order fact and order timeline views
- payment, refund, and webhook audit views
- inventory ledger, stock projection, and reconciliation views
- POS connector health and mapping reconciliation views

## Rollout Order

1. apply backend migrations through `1716000000000-OperationalFoundations.ts`
2. publish the matching DB views repo release against `compatibility/schema-contract.json`
3. refresh materialized views that project orders, payments, inventory, or POS sync state
4. shift traffic to the backend release after readiness and smoke checks pass

## Rollback

Rollback requires restoring both the backend application and any DB views definitions that depend on this contract. If materialized views were refreshed after rollout, refresh them again after rollback so they match the restored SQL definitions.
