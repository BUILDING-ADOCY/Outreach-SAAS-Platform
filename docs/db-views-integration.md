# DB Views Integration

BakeStack backend owns transactional schema, write-path logic, and migrations. The separate `bakestake-db-views` repository owns SQL views and materialized views used for read models, reporting, and storefront projections.

This repository now exposes three compatibility artifacts:

- `compatibility/schema-contract.json`: generated, deterministic snapshot of the TypeORM table contract.
- `compatibility/schema-version.json`: manually versioned compatibility metadata plus the generated contract hash.
- `compatibility/db-views-dependencies.json`: explicit list of backend tables and columns consumed by the DB views repo.

## Required workflow

When a migration touches a table listed in `compatibility/db-views-dependencies.json`:

1. implement the migration and entity change in this repo
2. run `npm run schema:export`
3. review the generated `compatibility/schema-contract.json`
4. bump `compatibility/schema-version.json#schemaVersion`
5. annotate `breakingChanges` for column drops, renames, table drops, or incompatible type/nullability changes
6. update the DB views release note file referenced by `releaseNotesPath`
7. update the separate DB views repo to consume the new contract
8. run `npm run schema:validate`

## CI enforcement

`npm run schema:validate` performs four checks:

1. regenerates the schema contract from TypeORM metadata and fails if `compatibility/schema-contract.json` is stale
2. validates that all tables and columns declared in `compatibility/db-views-dependencies.json` still exist
3. compares the current contract to the base git ref and requires a `schemaVersion` bump when view-managed tables changed
4. fails when breaking changes are not annotated or release notes are missing

## Breaking-change policy

These changes are treated as breaking for the DB views repo:

- dropping a view-managed table
- dropping a consumed column
- changing a consumed column type
- changing a consumed column nullability
- changing a tenant-boundary column

Column renames are intentionally treated as `drop_column` + `add_column`. That means they fail CI until compatibility handling is documented.

## Materialized views

Assume materialized views require a refresh after any schema change that affects a consumed table, even for additive columns. `compatibility/schema-version.json#materializedViewRefreshRequired` remains `true` until the DB views repo proves otherwise.

## Commands

```bash
npm run schema:export
npm run schema:validate
```

## Source-of-truth boundaries

- Backend repo: migrations, tables, indexes, foreign keys, transactional invariants
- DB views repo: view SQL, materialized view SQL, refresh strategy, read-model semantics
- Shared contract: `compatibility/` artifacts plus the release note referenced by `schema-version.json`
