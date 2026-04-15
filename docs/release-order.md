# Release Order

This document defines rollout order between the BakeStack backend and the separate DB views repository.

## Additive backend changes

Examples:

- adding nullable columns
- adding new tables that existing views do not reference
- adding non-breaking indexes

Preferred order:

1. deploy backend migrations
2. deploy DB views repo changes
3. refresh materialized views if the views repo changed
4. shift traffic to the new backend release

Backend-first is acceptable here because older views continue to function until they opt into the new columns.

## Breaking schema changes for existing views

Examples:

- renaming or dropping a consumed column
- changing a consumed column type
- changing a tenant-boundary field
- dropping a table consumed by a view

Required order:

1. ship compatibility handling in the DB views repo first, or deploy dual-read / transitional views
2. deploy backend migrations
3. deploy backend application code
4. refresh materialized views
5. verify DB views outputs before shifting traffic fully

Do not deploy the backend first when a live DB view would break on the new schema.

## Rollback implications

- Backend rollback is only safe if the DB views repo can still query the pre-rollback schema.
- If the backend migration is not backward compatible, rollback requires restoring both schema and DB views repo together.
- Materialized views may need an explicit refresh after both forward and rollback operations.

## Operational checklist

1. Review `compatibility/schema-version.json`.
2. Read the release note referenced by `releaseNotesPath`.
3. Apply backend migrations.
4. Apply DB views repo release in the documented order.
5. Refresh materialized views if required.
6. Verify health endpoints and read-model queries.

See [DB Views Integration](/Users/surajmahapatra/Desktop/OUTREACH BACKEND/docs/db-views-integration.md) for the CI and authoring workflow.
