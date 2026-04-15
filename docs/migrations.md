# Migrations

## Commands

Development:

```bash
npm run migration:run
npm run migration:revert
```

Compiled production:

```bash
npm run build
npm run migration:run:prod
npm run migration:revert:prod
```

## Boot behaviour

Use `RUN_MIGRATIONS_ON_BOOT=true` only for controlled local or single-instance environments. In production, run migrations before shifting traffic to the new release.

## Current schema additions for production hardening

- `audit_logs`
- `idempotency_keys`
- `inventory_movements`
- `payment_webhook_events`
- `refunds`

## Safe rollout

1. Build the release artifact.
2. Run forward migrations.
3. Start the new application version.
4. Verify `/api/health/ready`.
5. Run smoke tests.

## DB Views synchronization

When a migration changes a table consumed by the separate DB views repository:

1. Run `npm run schema:export`.
2. Review `compatibility/schema-contract.json`.
3. Bump `compatibility/schema-version.json#schemaVersion`.
4. Update `compatibility/schema-version.json#breakingChanges` for drops, renames, or type/nullability changes.
5. Add or update the release note file referenced by `releaseNotesPath`.
6. Run `npm run schema:validate`.

CI now fails when:

- the checked-in schema contract is stale
- a DB-view dependency column is missing
- a view-relevant schema change does not bump `schemaVersion`
- breaking changes are not annotated
- release notes for the DB views repo are missing

See [DB Views Integration](/Users/surajmahapatra/Desktop/OUTREACH BACKEND/docs/db-views-integration.md) and [Release Order](/Users/surajmahapatra/Desktop/OUTREACH BACKEND/docs/release-order.md).
