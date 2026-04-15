# Schema Contract

The backend publishes a deterministic schema contract at `compatibility/schema-contract.json`. It is generated from TypeORM entity metadata and is the interface consumed by the separate DB views repository.

## Contract shape

Each table entry includes:

- `table`: physical PostgreSQL table name
- `entity`: source entity class
- `domain`: logical ownership area such as `catalog`, `inventory`, `order`, `payment`, or `pos`
- `tenantBoundary`: tenant scoping metadata, including the column that read models must preserve
- `columns`: name, property, type, nullability, uniqueness, default, and enum metadata
- `foreignKeys`: referenced table and column bindings
- `indices` and `uniqueConstraints`: read-model relevant access and uniqueness hints

## Companion manifests

- `compatibility/schema-version.json`
  - manual release metadata
  - current `schemaVersion`
  - generated `contractHash`
  - latest migration file
  - release note path for the DB views repo
  - breaking change annotations
- `compatibility/db-views-dependencies.json`
  - explicit list of view-consumed tables and columns
  - tenant-boundary expectations
  - example view-model consumers

## Update rules

1. Regenerate the contract whenever entity or migration changes affect view-managed tables.
2. Keep tenant-boundary fields stable unless the DB views repo is updated in lockstep.
3. Record every incompatible change in `schema-version.json#breakingChanges`.
4. Never ship a schema change that modifies view-consumed tables without a matching release note.

## Why this exists

The DB views repo cannot safely infer semantic intent from migrations alone. The schema contract makes backend changes explicit, versioned, and reviewable before the read-model SQL is released.
