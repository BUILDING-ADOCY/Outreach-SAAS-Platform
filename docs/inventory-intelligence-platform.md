# Inventory Intelligence And Notification Platform

BakeStack is an internal bakery operations CRM. Inventory is not a passive table and not a storefront stock flag. It is a multi-tenant operational engine that accepts structured uploads, stages and validates inventory transactions, commits stock changes safely, emits domain events, refreshes downstream modules, and drives operational notifications.

This document defines the exact next-step architecture for:

- NestJS module boundaries
- PostgreSQL schema
- API contracts
- upload parsing and validation pipeline
- event propagation
- notification and alert rules
- rollout strategy

It is intentionally aligned to the current repository foundations:

- current `menu` inventory logic becomes the seed for `stock-movements` and `stock-balances`
- current `notification` module becomes the delivery core
- current `outbox` module becomes the event publication backbone
- current `audit` module remains the authoritative operational audit layer
- current BullMQ infrastructure is extended rather than replaced

## A. System architecture

## A1. Core model

The correct platform model is:

1. Uploads create intake records and store original files.
2. Parsers transform files into normalized staging rows.
3. Mappers resolve items, branches, suppliers, units, and related references.
4. Validators mark rows valid, invalid, or review-required.
5. Committers create immutable stock movements inside transactions.
6. `stock_movements` remain the source of truth.
7. `stock_balances`, batch availability, reorder recommendations, and readiness flags are derived/current-state tables.
8. Every committed transaction emits domain events through the outbox.
9. Event consumers refresh purchasing, production, order readiness, reporting, and notifications.

## A2. Runtime layers

### 1. Intake layer

- receives CSV/XLSX uploads
- stores source file metadata
- detects upload type
- creates upload session and row staging records
- exposes preview before commit

### 2. Parsing and normalization layer

- parses files asynchronously
- applies header alias detection
- converts values to canonical types
- resolves units into base units
- normalizes dates, names, branch labels, and supplier codes

### 3. Mapping and validation layer

- resolves item mapping using SKU, alias, barcode, supplier item code, normalized name
- resolves branch and storage locations
- resolves supplier references
- validates business rules
- produces row-level error payloads and confidence scores

### 4. Transaction engine

- turns staged rows into stock movement intents
- locks affected balances and relevant batches
- applies FIFO and FEFO allocation where required
- persists `stock_movements`, `stock_batches`, `stock_balances`, `stock_reservations`, and variance logs
- maintains idempotency and auditability

### 5. Propagation layer

- publishes outbox/domain events
- updates reorder state
- refreshes production feasibility
- updates order fulfillability
- updates dispatch readiness
- triggers reporting refresh jobs

### 6. Notification and alert layer

- creates in-app notifications
- creates dashboard alerts
- sends critical email notifications
- records delivery outcomes and escalations

### 7. Read-model and reporting layer

- updates operational snapshots for dashboard queries
- computes branch stock intelligence
- computes expiring stock and low-stock candidates
- computes upload health and reconciliation variance views

## A3. High-level flow

```mermaid
flowchart LR
  UI["CRM Upload Center / Inventory Console"] --> API["NestJS Inventory APIs"]
  API --> FILES["Upload Intake + File Registry"]
  FILES --> PARSE["Parser + Normalizer Workers"]
  PARSE --> STAGE["Row Staging + Mapping + Validation"]
  STAGE --> PREVIEW["Preview / Review / Partial Fix"]
  PREVIEW --> COMMIT["Transaction Commit Engine"]
  COMMIT --> MOVES["stock_movements (source of truth)"]
  COMMIT --> BAL["stock_balances / stock_batches / reservations"]
  COMMIT --> OUTBOX["domain_events / event_processing_logs"]
  OUTBOX --> PROP["Propagation Workers"]
  PROP --> PUR["Purchasing recommendations"]
  PROP --> PROD["Production feasibility"]
  PROP --> ORD["Order fulfillability"]
  PROP --> DISP["Dispatch readiness"]
  PROP --> REPORT["Reporting refresh"]
  OUTBOX --> RULES["Notification Rules Engine"]
  RULES --> ALERTS["alerts + notifications"]
  ALERTS --> EMAIL["Email / future SMS / WhatsApp"]
  COMMIT --> AUDIT["audit_logs"]
```

## A4. UI screen map

The current `InventoryPage.tsx` becomes the entry point to a wider inventory console.

### Required CRM routes

- `/inventory`
  - inventory dashboard
- `/inventory/uploads`
  - upload center
- `/inventory/uploads/:uploadId`
  - upload preview and validation summary
- `/inventory/uploads/:uploadId/mappings`
  - unresolved item, branch, and supplier mapping review
- `/inventory/balances`
  - branch, location, and item balances
- `/inventory/batches`
  - batch ledger with FEFO and expiry state
- `/inventory/movements`
  - movement timeline and filters
- `/inventory/transfers`
  - transfer creation and pending receipts
- `/inventory/adjustments`
  - adjustment console
- `/inventory/reconciliation`
  - reconciliation runs and variance review
- `/inventory/rules`
  - thresholds, reorder rules, anomaly rules
- `/notifications`
  - notification center
- `/alerts`
  - alert triage, acknowledgement, resolution

### Inventory dashboard panels

- tenant and branch stock health
- low-stock backlog
- out-of-stock criticals
- expiring batches
- upload health and recent commits
- transfer pending receipt
- reconciliation variance
- high wastage warnings
- planned production shortages

## B. NestJS module and file structure

The current `menu` inventory services are too tightly coupled to product stock and direct writes. The target structure separates intake, staging, stock ledger, propagation, and notifications.

## B1. Target module tree

```text
src/
  common/
    enums/
      inventory-item-type.enum.ts
      inventory-upload-status.enum.ts
      inventory-upload-type.enum.ts
      notification-severity.enum.ts
      notification-channel.enum.ts
      notification-state.enum.ts
      stock-movement-type.enum.ts
      stock-batch-status.enum.ts
      reconciliation-status.enum.ts
    events/
      inventory-event-names.ts
      notification-event-names.ts
    interfaces/
      inventory-context.interface.ts
      staging-result.interface.ts

  infrastructure/
    queue/
      queue.constants.ts
      queue.service.ts

  modules/
    inventory/
      inventory.module.ts
      inventory-dashboard.controller.ts
      inventory-dashboard.service.ts
      dto/
        query-inventory-dashboard.dto.ts
        query-stock-balances.dto.ts
        query-stock-batches.dto.ts
        query-stock-movements.dto.ts

    inventory-uploads/
      inventory-uploads.module.ts
      inventory-uploads.controller.ts
      inventory-uploads.service.ts
      inventory-upload-preview.service.ts
      inventory-upload-commit.service.ts
      dto/
        create-inventory-upload.dto.ts
        detect-upload-type.dto.ts
        query-inventory-uploads.dto.ts
        update-upload-mapping.dto.ts
        commit-upload.dto.ts
      entities/
        inventory-upload.entity.ts
        inventory-upload-file.entity.ts
        inventory-upload-row.entity.ts
        inventory-upload-error.entity.ts
        inventory-upload-mapping.entity.ts
        inventory-staging-transaction.entity.ts
      jobs/
        inventory-upload-parse.worker.ts
        inventory-upload-validate.worker.ts
        inventory-upload-commit.worker.ts

    inventory-parser/
      inventory-parser.module.ts
      inventory-parser.service.ts
      parsers/
        csv-parser.service.ts
        xlsx-parser.service.ts
      detectors/
        upload-type-detector.service.ts
        header-alias-detector.service.ts
      normalizers/
        quantity-normalizer.service.ts
        date-normalizer.service.ts
        identifier-normalizer.service.ts
        branch-normalizer.service.ts
        supplier-normalizer.service.ts
        unit-normalizer.service.ts

    inventory-mapping/
      inventory-mapping.module.ts
      inventory-mapping.service.ts
      item-mapper.service.ts
      branch-mapper.service.ts
      supplier-mapper.service.ts
      location-mapper.service.ts
      confidence-scoring.service.ts
      entities/
        inventory-item.entity.ts
        inventory-item-identifier.entity.ts
        stock-location.entity.ts

    inventory-rules/
      inventory-rules.module.ts
      inventory-validation.service.ts
      inventory-anomaly.service.ts
      reorder-rule-engine.service.ts
      threshold-evaluator.service.ts
      validators/
        mandatory-fields.validator.ts
        duplicate-row.validator.ts
        negative-stock.validator.ts
        expiry.validator.ts
        transfer.validator.ts
        po-receipt.validator.ts
        production-consumption.validator.ts
        anomaly.validator.ts
        reconciliation.validator.ts

    stock-movements/
      stock-movements.module.ts
      stock-movements.service.ts
      stock-commit.service.ts
      stock-ledger-query.service.ts
      entities/
        stock-movement.entity.ts
        stock-reservation.entity.ts

    stock-balances/
      stock-balances.module.ts
      stock-balances.service.ts
      stock-balance-lock.service.ts
      entities/
        stock-balance.entity.ts
        stock-threshold.entity.ts
        stock-reorder-rule.entity.ts
        stock-variance-log.entity.ts

    stock-batches/
      stock-batches.module.ts
      stock-batches.service.ts
      fifo-allocation.service.ts
      fefo-allocation.service.ts
      batch-expiry.service.ts
      entities/
        stock-batch.entity.ts

    inventory-reconciliation/
      inventory-reconciliation.module.ts
      inventory-reconciliation.controller.ts
      inventory-reconciliation.service.ts
      inventory-reconciliation-runner.service.ts
      entities/
        inventory-reconciliation-run.entity.ts
        inventory-reconciliation-item.entity.ts

    inventory-propagation/
      inventory-propagation.module.ts
      inventory-propagation.service.ts
      inventory-domain-event-publisher.service.ts
      consumers/
        purchasing-propagation.consumer.ts
        production-propagation.consumer.ts
        order-readiness.consumer.ts
        dispatch-readiness.consumer.ts
        reporting-refresh.consumer.ts
      entities/
        event-processing-log.entity.ts
        module-sync-log.entity.ts

    notifications/
      notifications.module.ts
      notifications.controller.ts
      notifications.service.ts
      notifications-query.service.ts
      entities/
        notification.entity.ts
        notification-template.entity.ts

    notification-rules/
      notification-rules.module.ts
      notification-rules.controller.ts
      notification-rules.service.ts
      notification-rule-evaluator.service.ts
      entities/
        notification-rule.entity.ts
        notification-subscription.entity.ts

    notification-delivery/
      notification-delivery.module.ts
      notification-delivery.service.ts
      providers/
        email-notification.provider.ts
        in-app-notification.provider.ts
        provider.interface.ts
      workers/
        notification-delivery.worker.ts
      entities/
        notification-delivery.entity.ts

    alerts/
      alerts.module.ts
      alerts.controller.ts
      alerts.service.ts
      alert-resolution.service.ts
      entities/
        alert-event.entity.ts
        alert-acknowledgement.entity.ts

    audit/
      audit.module.ts
      audit.service.ts
      entities/
        audit-log.entity.ts

    outbox/
      outbox.module.ts
      outbox.service.ts
      outbox-publisher.worker.ts
      entities/
        domain-event.entity.ts
```

## B2. Current module evolution

- current `MenuModule.InventoryService`
  - split into `stock-movements`, `stock-balances`, `stock-batches`, and `inventory`
- current `NotificationModule`
  - becomes delivery-only core
- current `OutboxModule`
  - gains publisher worker plus `event_processing_logs`
- current `Location` domain
  - becomes `branches` and `stock_locations`

## B3. Queue topology

Extend the existing BullMQ constants with:

```ts
APP_QUEUE_NAMES = {
  NOTIFICATIONS: "notifications",
  ANALYTICS: "analytics-projections",
  POS_SYNC: "pos-sync",
  WEBHOOKS: "webhooks",
  INVENTORY_UPLOADS: "inventory-uploads",
  INVENTORY_VALIDATION: "inventory-validation",
  INVENTORY_COMMITS: "inventory-commits",
  INVENTORY_PROPAGATION: "inventory-propagation",
  RECONCILIATION: "inventory-reconciliation",
  REPORT_REFRESH: "report-refresh",
  DEAD_LETTER: "dead-letter",
}
```

## C. DB schema changes

## C1. Conventions

### Naming

- snake_case
- UUID primary keys
- `tenant_id` required on all operational tables
- `bakery_id` retained for brand or legal-entity scope where needed
- `branch_id` required on branch-relevant tables
- `created_at`, `updated_at`, `created_by`, `updated_by`

### Common data types

- quantities: `numeric(14,4)`
- prices and costs: `numeric(14,2)`
- flexible metadata: `jsonb`
- timestamps: `timestamptz`

### Required existing migrations

The current codebase has:

- `inventory_movements`
- `inventory_stocks`
- `audit_logs`
- `domain_events`

The new inventory platform replaces direct-write stock behavior with:

- `stock_movements`
- `stock_balances`
- `stock_batches`
- upload staging and notification tables

## C2. New foundational tables

These are required in addition to the user-requested list because the platform cannot support raw materials, packaging, semi-finished goods, aliases, and storage locations without them.

```sql
inventory_items (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  item_type varchar(32) not null, -- RAW_MATERIAL | PACKAGING | SEMI_FINISHED | FINISHED_GOOD
  status varchar(24) not null default 'ACTIVE',
  canonical_name varchar(255) not null,
  normalized_name varchar(255) not null,
  sku varchar(120),
  barcode varchar(120),
  default_uom_id uuid not null,
  base_uom_id uuid not null,
  shelf_life_days int,
  track_expiry boolean not null default false,
  track_batches boolean not null default true,
  allow_negative_override boolean not null default false,
  costing_method varchar(24) not null default 'FIFO',
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- indexes:
-- unique (tenant_id, sku) where sku is not null
-- unique (tenant_id, barcode) where barcode is not null
-- index (tenant_id, item_type, status)
-- index (tenant_id, normalized_name)
```

```sql
inventory_item_identifiers (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  item_id uuid not null references inventory_items(id) on delete cascade,
  identifier_type varchar(40) not null, -- SKU | ALIAS | BARCODE | SUPPLIER_ITEM_CODE | NORMALIZED_NAME
  identifier_value varchar(255) not null,
  supplier_id uuid,
  confidence_rank int not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, identifier_type, identifier_value, coalesce(supplier_id, '00000000-0000-0000-0000-000000000000'))
-- index (tenant_id, item_id)
```

```sql
stock_locations (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  location_type varchar(32) not null, -- KITCHEN | STORE_ROOM | FREEZER | DISPLAY | DISPATCH
  name varchar(160) not null,
  normalized_name varchar(160) not null,
  code varchar(80),
  is_active boolean not null default true,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, branch_id, normalized_name)
-- unique (tenant_id, branch_id, code) where code is not null
```

```sql
unit_conversions (
  id uuid primary key,
  tenant_id uuid not null,
  from_uom_id uuid not null,
  to_uom_id uuid not null,
  multiplier numeric(18,6) not null,
  rounding_scale int not null default 4,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, from_uom_id, to_uom_id)
```

## C3. Upload intake and staging tables

```sql
inventory_uploads (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid,
  upload_type varchar(48) not null,
  detection_mode varchar(24) not null default 'AUTO', -- AUTO | TEMPLATE
  status varchar(32) not null default 'UPLOADED',
  template_name varchar(120),
  original_file_name varchar(255) not null,
  source_mime_type varchar(120) not null,
  source_hash varchar(128) not null,
  row_count int not null default 0,
  valid_row_count int not null default 0,
  invalid_row_count int not null default 0,
  warning_row_count int not null default 0,
  committed_row_count int not null default 0,
  idempotency_key varchar(160),
  commit_mode varchar(24) not null default 'STRICT', -- STRICT | VALID_ROWS_ONLY
  parse_started_at timestamptz,
  parse_finished_at timestamptz,
  committed_at timestamptz,
  failure_reason text,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid not null,
  updated_by uuid
)
-- unique (tenant_id, source_hash, upload_type)
-- unique (tenant_id, idempotency_key) where idempotency_key is not null
-- index (tenant_id, status, created_at desc)
-- index (tenant_id, upload_type, created_at desc)
```

```sql
inventory_upload_files (
  id uuid primary key,
  tenant_id uuid not null,
  upload_id uuid not null references inventory_uploads(id) on delete cascade,
  file_role varchar(24) not null, -- ORIGINAL | NORMALIZED_EXPORT | ERROR_EXPORT
  storage_key varchar(255) not null,
  storage_provider varchar(40) not null,
  byte_size bigint not null,
  checksum varchar(128) not null,
  created_at timestamptz not null,
  created_by uuid not null
)
-- index (tenant_id, upload_id, file_role)
```

```sql
inventory_upload_rows (
  id uuid primary key,
  tenant_id uuid not null,
  upload_id uuid not null references inventory_uploads(id) on delete cascade,
  row_number int not null,
  row_hash varchar(128) not null,
  raw_payload jsonb not null,
  normalized_payload jsonb,
  validation_status varchar(24) not null default 'PENDING', -- PENDING | VALID | INVALID | REVIEW
  mapping_status varchar(24) not null default 'PENDING', -- PENDING | RESOLVED | UNRESOLVED | AMBIGUOUS
  commit_status varchar(24) not null default 'PENDING', -- PENDING | COMMITTED | SKIPPED | FAILED
  confidence_score numeric(5,2),
  duplicate_of_row_id uuid,
  created_at timestamptz not null,
  updated_at timestamptz not null
)
-- unique (upload_id, row_number)
-- unique (upload_id, row_hash)
-- index (tenant_id, upload_id, validation_status)
-- index (tenant_id, upload_id, mapping_status)
```

```sql
inventory_upload_errors (
  id uuid primary key,
  tenant_id uuid not null,
  upload_id uuid not null references inventory_uploads(id) on delete cascade,
  upload_row_id uuid references inventory_upload_rows(id) on delete cascade,
  error_code varchar(80) not null,
  field_name varchar(120),
  severity varchar(16) not null, -- INFO | WARNING | ERROR | CRITICAL
  message text not null,
  details jsonb,
  created_at timestamptz not null
)
-- index (tenant_id, upload_id, severity)
-- index (tenant_id, upload_row_id)
```

```sql
inventory_upload_mappings (
  id uuid primary key,
  tenant_id uuid not null,
  upload_id uuid not null references inventory_uploads(id) on delete cascade,
  upload_row_id uuid references inventory_upload_rows(id) on delete cascade,
  mapping_type varchar(32) not null, -- ITEM | BRANCH | LOCATION | SUPPLIER | UOM
  source_value varchar(255) not null,
  resolved_entity_type varchar(40),
  resolved_entity_id uuid,
  resolution_method varchar(40), -- EXACT_SKU | BARCODE | ALIAS | SUPPLIER_ITEM | NORMALIZED_NAME | MANUAL
  confidence_score numeric(5,2),
  is_manual_override boolean not null default false,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, upload_id, mapping_type)
-- index (tenant_id, resolved_entity_id)
```

```sql
inventory_staging_transactions (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  upload_id uuid not null references inventory_uploads(id) on delete cascade,
  upload_row_id uuid not null references inventory_upload_rows(id) on delete cascade,
  transaction_type varchar(48) not null,
  branch_id uuid,
  stock_location_id uuid,
  item_id uuid not null,
  related_supplier_id uuid,
  related_po_id uuid,
  related_grn_id uuid,
  related_transfer_group_id uuid,
  related_production_batch_id uuid,
  related_reconciliation_run_id uuid,
  source_batch_code varchar(120),
  destination_branch_id uuid,
  destination_location_id uuid,
  quantity_base numeric(14,4) not null,
  unit_cost numeric(14,2),
  effective_at timestamptz not null,
  expiry_at timestamptz,
  metadata jsonb,
  validation_status varchar(24) not null default 'VALID',
  commit_status varchar(24) not null default 'PENDING',
  created_at timestamptz not null,
  updated_at timestamptz not null
)
-- index (tenant_id, upload_id, commit_status)
-- index (tenant_id, branch_id, item_id)
```

## C4. Stock source-of-truth and derived-state tables

```sql
stock_movements (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  batch_id uuid,
  movement_type varchar(48) not null,
  direction varchar(8) not null, -- IN | OUT | HOLD | RELEASE | ADJUST
  quantity_base numeric(14,4) not null,
  quantity_before numeric(14,4) not null,
  quantity_after numeric(14,4) not null,
  unit_cost numeric(14,2),
  total_cost numeric(14,2),
  source_module varchar(48) not null, -- UPLOAD | PURCHASE | PRODUCTION | ORDER | RECONCILIATION | MANUAL
  source_entity_type varchar(48),
  source_entity_id uuid,
  source_upload_id uuid,
  source_staging_transaction_id uuid,
  idempotency_key varchar(160),
  reason_code varchar(80),
  note text,
  metadata jsonb,
  occurred_at timestamptz not null,
  created_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, idempotency_key) where idempotency_key is not null
-- index (tenant_id, branch_id, item_id, occurred_at desc)
-- index (tenant_id, batch_id, occurred_at desc)
-- index (tenant_id, source_module, source_entity_id)
```

```sql
stock_batches (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  batch_code varchar(120) not null,
  supplier_id uuid,
  goods_receipt_id uuid,
  purchase_order_id uuid,
  manufacture_date date,
  expiry_date date,
  received_qty_base numeric(14,4) not null default 0,
  available_qty_base numeric(14,4) not null default 0,
  reserved_qty_base numeric(14,4) not null default 0,
  consumed_qty_base numeric(14,4) not null default 0,
  wasted_qty_base numeric(14,4) not null default 0,
  status varchar(24) not null default 'ACTIVE', -- ACTIVE | EXPIRING | EXPIRED | DEPLETED | QUARANTINED
  batch_cost_per_base numeric(14,2),
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, branch_id, item_id, batch_code)
-- index (tenant_id, branch_id, expiry_date)
-- index (tenant_id, item_id, status)
```

```sql
stock_balances (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  batch_id uuid,
  on_hand_qty_base numeric(14,4) not null default 0,
  reserved_qty_base numeric(14,4) not null default 0,
  damaged_qty_base numeric(14,4) not null default 0,
  in_transit_qty_base numeric(14,4) not null default 0,
  last_movement_id uuid,
  last_reconciled_at timestamptz,
  balance_version bigint not null default 0,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, branch_id, coalesce(stock_location_id, '00000000-0000-0000-0000-000000000000'), item_id, coalesce(batch_id, '00000000-0000-0000-0000-000000000000'))
-- index (tenant_id, branch_id, item_id)
-- index (tenant_id, item_id, updated_at desc)
```

```sql
stock_reservations (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  batch_id uuid,
  reservation_type varchar(40) not null, -- ORDER | PRODUCTION | TRANSFER | RECONCILIATION
  source_entity_type varchar(48) not null,
  source_entity_id uuid not null,
  reserved_qty_base numeric(14,4) not null,
  status varchar(24) not null default 'ACTIVE', -- ACTIVE | RELEASED | CONSUMED | CANCELLED
  expires_at timestamptz,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, branch_id, item_id, status)
-- unique (tenant_id, reservation_type, source_entity_id, item_id, coalesce(batch_id, '00000000-0000-0000-0000-000000000000'))
```

```sql
stock_thresholds (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  low_stock_qty_base numeric(14,4) not null,
  critical_stock_qty_base numeric(14,4),
  reorder_qty_base numeric(14,4),
  reorder_uom_id uuid,
  expiry_warning_days int,
  abnormal_drop_percent numeric(5,2),
  wastage_spike_percent numeric(5,2),
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, branch_id, coalesce(stock_location_id, '00000000-0000-0000-0000-000000000000'), item_id)
```

```sql
stock_reorder_rules (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid,
  item_id uuid references inventory_items(id),
  supplier_id uuid,
  rule_type varchar(40) not null, -- MIN_MAX | DAYS_OF_COVER | FIXED_REORDER | FORECAST_DRIVEN
  lead_time_days int not null default 0,
  min_qty_base numeric(14,4),
  max_qty_base numeric(14,4),
  reorder_point_qty_base numeric(14,4),
  suggested_order_qty_base numeric(14,4),
  is_active boolean not null default true,
  priority int not null default 100,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, branch_id, supplier_id, is_active)
-- index (tenant_id, item_id, is_active)
```

```sql
stock_variance_logs (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  batch_id uuid,
  variance_type varchar(40) not null, -- COUNT_VARIANCE | PO_MISMATCH | TRANSFER_MISMATCH | CONSUMPTION_VARIANCE
  expected_qty_base numeric(14,4),
  actual_qty_base numeric(14,4),
  variance_qty_base numeric(14,4) not null,
  variance_cost numeric(14,2),
  source_entity_type varchar(48),
  source_entity_id uuid,
  severity varchar(16) not null,
  note text,
  metadata jsonb,
  created_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, branch_id, variance_type, created_at desc)
```

## C5. Reconciliation tables

```sql
inventory_reconciliation_runs (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid not null,
  stock_location_id uuid,
  run_type varchar(32) not null, -- CYCLE_COUNT | FULL_COUNT | BATCH_CHECK
  status varchar(24) not null default 'OPEN',
  scheduled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  counted_by uuid,
  approved_by uuid,
  note text,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, branch_id, status, created_at desc)
```

```sql
inventory_reconciliation_items (
  id uuid primary key,
  tenant_id uuid not null,
  reconciliation_run_id uuid not null references inventory_reconciliation_runs(id) on delete cascade,
  branch_id uuid not null,
  stock_location_id uuid,
  item_id uuid not null references inventory_items(id),
  batch_id uuid,
  expected_qty_base numeric(14,4) not null,
  counted_qty_base numeric(14,4),
  variance_qty_base numeric(14,4),
  variance_status varchar(24) not null default 'PENDING', -- PENDING | MATCHED | VARIANCE | ADJUSTED
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (reconciliation_run_id, item_id, coalesce(batch_id, '00000000-0000-0000-0000-000000000000'), coalesce(stock_location_id, '00000000-0000-0000-0000-000000000000'))
```

## C6. Notification and alert tables

```sql
notifications (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid,
  user_id uuid,
  role_key varchar(80),
  severity varchar(16) not null, -- INFO | WARNING | CRITICAL
  category varchar(40) not null, -- INVENTORY | UPLOAD | ALERT | TRANSFER | RECONCILIATION
  title varchar(255) not null,
  body text not null,
  entity_type varchar(48),
  entity_id uuid,
  source_event_name varchar(160),
  is_read boolean not null default false,
  read_at timestamptz,
  state varchar(24) not null default 'OPEN', -- OPEN | ACKNOWLEDGED | RESOLVED | DISMISSED
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  escalation_level int not null default 0,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, user_id, is_read, created_at desc)
-- index (tenant_id, branch_id, severity, state, created_at desc)
-- index (tenant_id, entity_type, entity_id)
```

```sql
notification_rules (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid,
  rule_key varchar(120) not null,
  event_name varchar(160) not null,
  is_active boolean not null default true,
  severity_default varchar(16) not null,
  delivery_channels jsonb not null, -- ["IN_APP","EMAIL"]
  audience_definition jsonb not null, -- roles, users, branches, supplier owners
  condition_definition jsonb not null, -- threshold comparisons, metadata filters
  dedupe_window_minutes int not null default 60,
  escalation_policy jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, rule_key)
-- index (tenant_id, event_name, is_active)
```

```sql
notification_subscriptions (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  user_id uuid,
  role_key varchar(80),
  branch_id uuid,
  category varchar(40) not null,
  channel varchar(24) not null, -- IN_APP | EMAIL
  is_active boolean not null default true,
  preferences jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- index (tenant_id, category, channel, is_active)
```

```sql
notification_deliveries (
  id uuid primary key,
  tenant_id uuid not null,
  notification_id uuid not null references notifications(id) on delete cascade,
  channel varchar(24) not null,
  recipient varchar(255) not null,
  provider_key varchar(80) not null,
  provider_message_id varchar(255),
  delivery_status varchar(24) not null default 'QUEUED', -- QUEUED | SENT | FAILED | RETRYING
  error_message text,
  attempts int not null default 0,
  sent_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null
)
-- index (tenant_id, delivery_status, created_at desc)
-- index (tenant_id, notification_id, channel)
```

```sql
notification_templates (
  id uuid primary key,
  tenant_id uuid,
  template_key varchar(120) not null,
  channel varchar(24) not null,
  subject_template varchar(255),
  body_template text not null,
  is_system boolean not null default false,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (coalesce(tenant_id, '00000000-0000-0000-0000-000000000000'), template_key, channel, version)
```

```sql
alert_events (
  id uuid primary key,
  tenant_id uuid not null,
  bakery_id uuid not null,
  branch_id uuid,
  alert_type varchar(80) not null,
  severity varchar(16) not null,
  entity_type varchar(48),
  entity_id uuid,
  source_event_name varchar(160) not null,
  title varchar(255) not null,
  message text not null,
  status varchar(24) not null default 'OPEN',
  dedupe_key varchar(160),
  first_seen_at timestamptz not null,
  last_seen_at timestamptz not null,
  resolved_at timestamptz,
  metadata jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid
)
-- unique (tenant_id, dedupe_key) where dedupe_key is not null and status = 'OPEN'
-- index (tenant_id, branch_id, severity, status, created_at desc)
```

```sql
alert_acknowledgements (
  id uuid primary key,
  tenant_id uuid not null,
  alert_event_id uuid not null references alert_events(id) on delete cascade,
  user_id uuid not null,
  action varchar(24) not null, -- ACKNOWLEDGED | RESOLVED | REOPENED
  note text,
  created_at timestamptz not null
)
-- index (tenant_id, alert_event_id, created_at desc)
```

## C7. Event and synchronization tables

The current `domain_events` table stays and is extended behaviorally, not conceptually replaced.

```sql
domain_events (
  id uuid primary key,
  tenant_id uuid,
  bakery_id uuid,
  event_name varchar(160) not null,
  aggregate_type varchar(80),
  aggregate_id uuid,
  source_module varchar(48) not null,
  source_entity_type varchar(48),
  source_entity_id uuid,
  payload jsonb not null,
  status varchar(24) not null default 'PENDING',
  attempts int not null default 0,
  last_error varchar(255),
  published_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null
)
-- index (status, created_at)
-- index (tenant_id, source_module, created_at desc)
```

```sql
event_processing_logs (
  id uuid primary key,
  tenant_id uuid,
  domain_event_id uuid not null references domain_events(id) on delete cascade,
  consumer_key varchar(120) not null,
  processing_status varchar(24) not null, -- STARTED | SUCCEEDED | FAILED | SKIPPED
  attempts int not null default 0,
  error_message text,
  processed_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null
)
-- unique (domain_event_id, consumer_key)
-- index (processing_status, created_at)
```

```sql
module_sync_logs (
  id uuid primary key,
  tenant_id uuid not null,
  branch_id uuid,
  source_module varchar(48) not null,
  target_module varchar(48) not null,
  sync_reason varchar(120) not null,
  source_event_id uuid,
  sync_status varchar(24) not null, -- STARTED | SUCCEEDED | FAILED
  error_message text,
  payload jsonb,
  started_at timestamptz not null,
  finished_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null
)
-- index (tenant_id, target_module, sync_status, created_at desc)
```

## C8. Existing table changes

### Existing `inventory_movements`

- migrate to `stock_movements`
- replace `bakery_id`-only semantics with `tenant_id`, `bakery_id`, `branch_id`
- replace `product_id` and `product_variant_id` with `item_id` while retaining bridges for finished goods
- add `source_upload_id`, `batch_id`, `source_module`, `idempotency_key`

### Existing `inventory_stocks`

- replace with `stock_balances`
- keep current-state behavior, but derive from movement commits
- add reservations, batch linkage, balance versioning

### Existing `locations`

- rename logically to `branches`
- add child `stock_locations`

## D. API contract plan

All endpoints are internal CRM APIs. No public commerce routes exist in this design.

## D1. Upload center APIs

| Method | Path | Request DTO | Response |
|---|---|---|---|
| `POST` | `/inventory/uploads` | `CreateInventoryUploadDto` + multipart file | upload summary |
| `GET` | `/inventory/uploads` | `QueryInventoryUploadsDto` | paginated upload list |
| `GET` | `/inventory/uploads/:uploadId` | none | upload detail |
| `GET` | `/inventory/uploads/:uploadId/preview` | none | upload preview summary |
| `GET` | `/inventory/uploads/:uploadId/rows` | row filters | paginated row detail |
| `GET` | `/inventory/uploads/:uploadId/errors` | severity filters | row-level errors |
| `GET` | `/inventory/uploads/:uploadId/mappings` | mapping filters | unresolved and resolved mappings |
| `PATCH` | `/inventory/uploads/:uploadId/mappings/:mappingId` | `UpdateUploadMappingDto` | updated mapping |
| `POST` | `/inventory/uploads/:uploadId/reparse` | `DetectUploadTypeDto` | queued status |
| `POST` | `/inventory/uploads/:uploadId/validate` | none | queued status |
| `POST` | `/inventory/uploads/:uploadId/commit` | `CommitUploadDto` | queued status |
| `POST` | `/inventory/uploads/:uploadId/cancel` | none | cancelled upload |

### `CreateInventoryUploadDto`

```ts
type CreateInventoryUploadDto = {
  uploadType?: "INVENTORY_MASTER" | "OPENING_STOCK" | "STOCK_INWARD" | "STOCK_TRANSFER" | "STOCK_ADJUSTMENT" | "PRODUCTION_CONSUMPTION" | "FINISHED_GOODS_PRODUCTION" | "WASTAGE_EXPIRY_REMOVAL" | "SUPPLIER_ITEM_MAPPING" | "REORDER_THRESHOLD_CONFIG";
  detectionMode?: "AUTO" | "TEMPLATE";
  templateName?: string;
  branchId?: string;
  commitMode?: "STRICT" | "VALID_ROWS_ONLY";
  idempotencyKey?: string;
};
```

### `CommitUploadDto`

```ts
type CommitUploadDto = {
  commitMode?: "STRICT" | "VALID_ROWS_ONLY";
  allowNegativeOverride?: boolean;
  overrideReason?: string;
  expectedValidRowCount?: number;
};
```

## D2. Inventory query APIs

| Method | Path | Request DTO | Response |
|---|---|---|---|
| `GET` | `/inventory/dashboard` | `QueryInventoryDashboardDto` | stock health dashboard |
| `GET` | `/inventory/balances` | `QueryStockBalancesDto` | current-state balances |
| `GET` | `/inventory/batches` | `QueryStockBatchesDto` | batch ledger |
| `GET` | `/inventory/movements` | `QueryStockMovementsDto` | movement timeline |
| `GET` | `/inventory/transfers` | query params | transfer list |
| `GET` | `/inventory/adjustments` | query params | adjustment list |
| `GET` | `/inventory/reorder-recommendations` | query params | suggested purchasing actions |
| `GET` | `/inventory/expiring-batches` | query params | expiring and expired stock |

## D3. Direct inventory action APIs

| Method | Path | Request DTO | Purpose |
|---|---|---|---|
| `POST` | `/inventory/transfers` | `CreateStockTransferDto` | manual transfer create |
| `POST` | `/inventory/transfers/:id/receive` | `ReceiveTransferDto` | destination receipt |
| `POST` | `/inventory/adjustments` | `CreateStockAdjustmentDto` | privileged manual adjustment |
| `POST` | `/inventory/wastage` | `CreateWastageDto` | spoilage and expiry write-off |
| `POST` | `/inventory/reservations/release` | `ReleaseReservationDto` | release stale holds |
| `POST` | `/inventory/reconciliation-runs` | `CreateReconciliationRunDto` | start count cycle |
| `POST` | `/inventory/reconciliation-runs/:id/complete` | `CompleteReconciliationRunDto` | finalize run |

## D4. Notification and alert APIs

| Method | Path | Request DTO | Response |
|---|---|---|---|
| `GET` | `/notifications` | notification filters | inbox list |
| `PATCH` | `/notifications/:id/read` | none | read state |
| `PATCH` | `/notifications/:id/unread` | none | unread state |
| `PATCH` | `/notifications/:id/acknowledge` | note payload | ack state |
| `PATCH` | `/notifications/:id/resolve` | note payload | resolved state |
| `GET` | `/alerts` | alert filters | alert list |
| `POST` | `/alerts/:id/acknowledge` | note payload | ack event |
| `POST` | `/alerts/:id/resolve` | note payload | resolution event |
| `GET` | `/notification-rules` | filters | rule list |
| `POST` | `/notification-rules` | `CreateNotificationRuleDto` | new rule |
| `PATCH` | `/notification-rules/:id` | `UpdateNotificationRuleDto` | updated rule |
| `GET` | `/notification-subscriptions` | filters | subscription list |
| `PATCH` | `/notification-subscriptions/:id` | `UpdateNotificationSubscriptionDto` | updated subscription |

## D5. Permissions model

- `inventory.uploads.view`
- `inventory.uploads.manage`
- `inventory.balances.view`
- `inventory.batches.view`
- `inventory.movements.view`
- `inventory.adjustments.manage`
- `inventory.transfers.manage`
- `inventory.reconciliation.manage`
- `inventory.rules.manage`
- `notifications.view`
- `alerts.manage`

Branch-scoped access applies to every inventory and notification query that includes `branch_id`.

## E. Upload parsing pipeline

## E1. Supported upload types

1. Inventory master upload
2. Opening stock upload
3. Stock inward or GRN upload
4. Stock transfer upload
5. Stock adjustment upload
6. Production consumption upload
7. Finished goods production upload
8. Wastage or expiry removal upload
9. Supplier-item mapping upload
10. Reorder threshold configuration upload

## E2. Upload states

- `UPLOADED`
- `PARSING`
- `PARSED`
- `VALIDATED`
- `PARTIALLY_VALID`
- `FAILED`
- `COMMITTING`
- `COMMITTED`
- `CANCELLED`

## E3. Pipeline stages

### Stage 1: intake

- store original file in object storage or local adapter
- compute `source_hash`
- create `inventory_uploads`
- create `inventory_upload_files` with `file_role = ORIGINAL`
- enqueue parse job

### Stage 2: parse

- detect CSV or XLSX
- detect upload type if not provided
- detect column aliases from system templates and tenant aliases
- emit row payloads into `inventory_upload_rows`
- store raw row JSON

### Stage 3: normalize

- trim strings
- normalize names and identifiers
- resolve date formats
- convert quantities into base units
- normalize branch and location labels
- normalize supplier references
- build `normalized_payload`

### Stage 4: map

Mapping precedence:

1. explicit manual mapping override from `inventory_upload_mappings`
2. exact SKU match
3. exact barcode match
4. exact supplier item code plus supplier match
5. exact alias match
6. normalized canonical name match
7. fuzzy suggestion only for human review, never auto-commit

Branch resolution precedence:

1. exact branch id
2. exact branch code or slug
3. normalized branch name
4. manual mapping

Location resolution precedence:

1. exact stock location code
2. normalized location name within resolved branch
3. manual mapping

Supplier resolution precedence:

1. exact supplier id
2. exact supplier code
3. normalized supplier name

### Stage 5: validate

Mandatory checks:

- missing item
- missing quantity
- missing branch where required
- missing source or destination on transfers
- invalid supplier on inward or mapping uploads

Semantic checks:

- invalid unit conversion
- invalid expiry date
- duplicate row hash within upload
- quantity anomaly relative to threshold and historical baseline
- negative stock prevention for outward movements
- source and destination branch equality on transfers
- source batch or FEFO availability on consumption and wastage
- PO receipt mismatch
- production consumption sanity against BOM expectations

### Stage 6: preview

Preview response includes:

- upload summary
- row counts by state
- unresolved mappings
- warnings versus blocking errors
- staged transaction preview
- predicted stock impact by branch and item

### Stage 7: commit

Commit path:

1. fetch valid staging transactions
2. lock affected balance rows with `SELECT ... FOR UPDATE`
3. create or update batches
4. allocate batches via FIFO or FEFO for outward movements
5. write `stock_movements`
6. write or update `stock_balances`
7. write reservations, variance logs, and transfer records where needed
8. write audit records
9. write outbox events
10. mark rows committed
11. mark upload committed or partially valid

No upload may mutate stock directly before validation completes.

## E4. Validation and mapping strategy by upload type

### Inventory master upload

- validates item type, UOM, identifiers, tracking flags
- creates or updates `inventory_items` and identifiers

### Opening stock upload

- requires item, branch, optional batch, quantity
- creates opening `stock_movements` and opening batches if needed

### Stock inward or GRN upload

- requires supplier, branch, item, quantity, unit_cost
- links to PO and GRN where provided
- creates inward batch and movement

### Stock transfer upload

- requires source branch and destination branch
- creates paired `TRANSFER_OUT` and `TRANSFER_IN_TRANSIT`
- destination receipt finalizes `TRANSFER_IN`

### Stock adjustment upload

- requires privileged role for negative overrides
- creates adjustment movement and variance log

### Production consumption upload

- validates batch availability and BOM sanity
- consumes raw materials and semi-finished stock

### Finished goods production upload

- creates finished-goods stock and optional output batch
- links to production batch and cost reference

### Wastage or expiry removal upload

- requires reason and quantity
- applies FEFO on batch write-off
- creates wastage and expiry alerts if thresholds exceeded

### Supplier-item mapping upload

- updates identifier map using supplier code

### Reorder threshold configuration upload

- updates `stock_thresholds` and `stock_reorder_rules`

## E5. Row-level error model

Each invalid row returns:

```json
{
  "rowId": "uuid",
  "rowNumber": 17,
  "status": "INVALID",
  "errors": [
    {
      "code": "ITEM_UNRESOLVED",
      "field": "item_name",
      "severity": "ERROR",
      "message": "No inventory item matched supplier code and normalized name."
    }
  ],
  "mappings": [
    {
      "mappingType": "ITEM",
      "sourceValue": "Unsalted Butter 500g",
      "resolvedEntityId": null,
      "confidenceScore": 42.5
    }
  ]
}
```

## E6. Background job design

### Workers

- `InventoryUploadParseWorker`
- `InventoryUploadValidateWorker`
- `InventoryUploadCommitWorker`
- `InventoryPropagationWorker`
- `InventoryReconciliationWorker`
- `NotificationDeliveryWorker`
- `OutboxPublisherWorker`

### Job ordering

- parse job enqueues validate job
- validate job may enqueue notification event for failures or partials
- commit job emits outbox events
- outbox publisher fans out to propagation and notification consumers

### Failure handling

- every worker uses retries with exponential backoff
- terminal failures are written to dead-letter queue
- `event_processing_logs` prevent duplicate downstream side effects

## F. Notification rules engine design

## F1. Design principles

- notifications are not a single unread-message table
- alerts are deduplicated operational incidents
- notifications are audience-targeted deliveries of those incidents or informational events
- email is only one channel
- every delivery attempt is logged

## F2. Trigger catalog

| Trigger | Source event | Default severity | Primary audience |
|---|---|---|---|
| Low stock threshold reached | `stock.balance.changed` | warning | branch manager, inventory manager |
| Out of stock | `stock.balance.changed` | critical | branch manager, production manager |
| Expiring batch soon | `stock.batch.expiry_window_entered` | warning | branch manager, kitchen manager |
| Expired batch detected | `stock.batch.expired` | critical | branch manager, inventory manager |
| Upload success | `inventory.upload.committed` | info | upload initiator |
| Upload partial success | `inventory.upload.partially_valid` | warning | upload initiator, inventory manager |
| Upload failure | `inventory.upload.failed` | critical | upload initiator, inventory manager |
| Item mapping unresolved | `inventory.upload.mapping.unresolved` | warning | inventory manager |
| Abnormal stock drop | `inventory.stock_drop.anomalous` | critical | inventory manager, finance manager |
| Unusual stock adjustment | `inventory.adjustment.anomalous` | warning | branch manager, finance manager |
| Reorder recommendation generated | `inventory.reorder.generated` | info | purchasing manager |
| Transfer pending receipt | `inventory.transfer.pending_receipt` | warning | destination branch manager |
| Purchase inward mismatch | `inventory.purchase_inward.mismatch` | warning | purchasing manager |
| Insufficient stock for planned production | `inventory.production.shortage` | critical | production manager |
| High wastage spike | `inventory.wastage.spike` | critical | branch manager, finance manager |
| Reconciliation variance detected | `inventory.reconciliation.variance_detected` | critical | inventory manager, finance manager |

## F3. Rule evaluation model

Rule input:

- event name
- event payload
- current balance and threshold snapshots
- branch and role targeting
- tenant-level rule config

Rule definition:

```json
{
  "eventName": "stock.balance.changed",
  "conditions": {
    "itemType": ["RAW_MATERIAL", "PACKAGING"],
    "availableQtyLteField": "threshold.low_stock_qty_base",
    "branchIds": ["*"]
  },
  "severity": "WARNING",
  "channels": ["IN_APP", "EMAIL"],
  "audience": {
    "roles": ["inventory_manager", "branch_manager"]
  },
  "dedupeWindowMinutes": 120,
  "escalation": {
    "afterMinutes": 240,
    "nextSeverity": "CRITICAL",
    "extraRoles": ["owner"]
  }
}
```

## F4. Notification fan-out

1. domain event arrives
2. rule evaluator matches tenant rules
3. alert dedupe key is computed
4. `alert_events` is created or refreshed
5. `notifications` records are created per audience target
6. `notification_deliveries` are queued for email or other channels
7. provider success or failure is recorded

## F5. Acknowledgement and resolution

- acknowledgements are written to `alert_acknowledgements`
- alerts remain open until resolved
- resolution may require note and optional root-cause code
- reopening creates a new acknowledgement record and updates alert state

## G. Event propagation design

## G1. Core inventory events

The outbox emits:

- `inventory.upload.received`
- `inventory.upload.parsed`
- `inventory.upload.validated`
- `inventory.upload.partially_valid`
- `inventory.upload.failed`
- `inventory.upload.committed`
- `stock.movement.recorded`
- `stock.balance.changed`
- `stock.batch.created`
- `stock.batch.expired`
- `stock.threshold.breached`
- `stock.reorder.generated`
- `inventory.transfer.created`
- `inventory.transfer.pending_receipt`
- `inventory.transfer.received`
- `inventory.production.shortage_detected`
- `inventory.reconciliation.variance_detected`

## G2. Downstream consumers

### Purchasing

Consumes:

- `stock.threshold.breached`
- `stock.reorder.generated`
- `inventory.purchase_inward.mismatch`

Effects:

- creates purchase recommendations
- updates supplier demand planning
- updates inbound mismatch tasks

### Production

Consumes:

- `inventory.upload.committed`
- `stock.balance.changed`
- `stock.batch.expired`

Effects:

- recomputes production feasibility
- flags shortages against planned batches
- feeds MRP hooks

### Orders

Consumes:

- `stock.balance.changed`
- `inventory.production.shortage_detected`

Effects:

- refreshes order fulfillability
- marks affected orders as at risk
- updates allocation or reservation state

### Dispatch

Consumes:

- `stock.balance.changed`
- `inventory.transfer.received`
- `production.output.recorded`

Effects:

- refreshes dispatch readiness
- refreshes packed-ready indicators by branch

### Reporting

Consumes:

- all committed upload and stock movement events

Effects:

- refreshes inventory read models
- refreshes variance and wastage rollups
- refreshes alert backlog metrics

## G3. Sync log model

Each consumer writes `module_sync_logs` with:

- source module
- target module
- source event id
- status
- latency
- failure message if any

## G4. Reporting views

Add these views to the read-model database wave after schema rollout:

- `vw_inventory_branch_stock_snapshot`
- `vw_inventory_expiring_batches`
- `vw_inventory_upload_health`
- `vw_inventory_reorder_candidates`
- `vw_inventory_variance_summary`
- `vw_inventory_transfer_backlog`
- `vw_inventory_alert_backlog`

## H. Migration and rollout strategy

## H1. Phase 0: containment

Already true or partially true in current repo:

- inventory is internal-only
- audit exists
- outbox exists
- queue infrastructure exists
- notification delivery exists

## H2. Phase 1: additive schema foundation

- add `inventory_items`, identifiers, stock locations
- add upload staging tables
- add `stock_batches`, `stock_balances`, `stock_reservations`, thresholds, reorder rules
- add notification persistence tables
- keep current `inventory_movements` and `inventory_stocks` alive during compatibility period

## H3. Phase 2: dual-write compatibility

- route current manual inventory adjustments through new commit engine
- write both legacy and new balance state temporarily if needed
- backfill `inventory_items` for current finished goods from `products` and `product_variants`

## H4. Phase 3: upload center and staging cutover

- enable upload intake
- enable parse and validation workers
- expose preview, errors, and mapping review
- keep commit behind feature flag per tenant

## H5. Phase 4: propagation and notifications

- enable outbox publisher
- enable purchasing, production, order readiness, and reporting consumers
- enable alert and notification rules

## H6. Phase 5: reconciliation and advanced rules

- enable reconciliation runs
- enable anomaly detection and spike detection
- enable escalation workflows

## H7. Phase 6: legacy inventory teardown

- retire direct stock writes in `menu.service.ts` and `order.service.ts`
- retire old `inventory_stocks` table
- map legacy `inventory_movements` into `stock_movements`
- move inventory behavior fully out of `menu`

## H8. Data backfill strategy

### Finished goods

- create `inventory_items` rows from current products and variants
- link product and variant ids in `metadata` or bridge tables

### Current stocks

- backfill `stock_balances` from current `inventory_stocks`
- backfill `stock_movements` from legacy `inventory_movements`

### Branches

- treat current `locations` as `branches`
- introduce `stock_locations` per branch with seeded defaults:
  - `MAIN_STORE_ROOM`
  - `KITCHEN`
  - `FREEZER`
  - `DISPATCH`

## H9. Rollout controls

- feature flag upload commit by tenant
- feature flag notification rules by tenant
- dark-launch propagation consumers with sync logs first
- dual-run reporting until parity is proven

## I. Production risks and safeguards

## I1. Transaction integrity risks

### Risk

Concurrent commits can corrupt balances or over-consume batches.

### Safeguards

- `SELECT ... FOR UPDATE` on affected `stock_balances`
- deterministic batch allocation ordering
- optimistic `balance_version`
- idempotency keys on commits and movement creation

## I2. Silent negative stock

### Risk

Outward commits can drive hidden negative inventory.

### Safeguards

- hard validation before commit
- allow override only for privileged roles
- require override reason
- emit critical alert on override usage

## I3. Partial corrupt commits

### Risk

Half-applied upload creates mismatch between movements, balances, and batches.

### Safeguards

- upload commit always wrapped in a single database transaction per commit chunk
- movement write, balance update, batch update, reservation update, and audit write must succeed together
- failed chunk is rolled back fully

## I4. Duplicate imports

### Risk

Same file or same logical transfer is imported twice.

### Safeguards

- `source_hash`
- upload-level idempotency key
- row hash uniqueness
- staging dedupe by row hash plus upload id

## I5. Mapping ambiguity

### Risk

Auto-mapper chooses wrong item or branch.

### Safeguards

- do not auto-resolve low-confidence matches
- require manual review for ambiguous mappings
- persist mapping confidence and method

## I6. Queue and worker failures

### Risk

Parse or propagation workers fail after write.

### Safeguards

- dead-letter queue
- retry with backoff
- `event_processing_logs` idempotency barrier
- `module_sync_logs` operational visibility

## I7. Notification fatigue

### Risk

Teams ignore alerts because of duplicates or over-broadcasting.

### Safeguards

- rule-level dedupe windows
- role and branch audience targeting
- severity thresholds
- escalation only on unresolved alerts

## I8. Costing drift

### Risk

Purchasing and production costs diverge from stock ledger.

### Safeguards

- movement-level unit cost
- batch-level cost persistence
- source references to inward and production outputs
- finance-lite sync logs

## I9. Edge cases that must be handled explicitly

- upload with mixed date formats
- upload with branch labels that differ by case or punctuation
- supplier item code collision across suppliers
- FEFO requiring split issue across multiple batches
- transfer out committed but receipt delayed
- reconciliation count against expired or quarantined batch
- production consumption without explicit batch code
- item renamed after historical uploads
- manual override and later rollback

## I10. Audit and failure-handling strategy

Every critical operation writes:

- `audit_logs`
- `domain_events`
- `event_processing_logs`
- `module_sync_logs` where applicable

Audit actions must include:

- upload created
- upload parsed
- upload validation completed
- mapping manually overridden
- upload committed
- stock adjusted
- transfer created and received
- reconciliation approved
- alert acknowledged and resolved
- notification delivery failed for critical alert

## Exact next implementation wave

If implementation begins immediately, the strongest sequence is:

1. extract current `menu.inventory` writes behind a new `stock-commit.service`
2. add `inventory_items`, `stock_balances`, `stock_batches`, `inventory_uploads`, and notification persistence tables
3. add upload intake and parse workers
4. add validation, preview, and commit endpoints
5. emit outbox events from committed staging transactions
6. add propagation consumers and notification rules
7. move UI from single inventory table to upload center plus ledger views

That keeps the current repo working while moving it toward an event-driven inventory intelligence platform instead of a direct stock-edit screen.
