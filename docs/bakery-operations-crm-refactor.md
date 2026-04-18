# BakeStack Bakery Operations CRM Refactor

## Current prototype baseline

The repository now has a CRM-only prototype baseline:

- Public cart, public order, and public payment entry points are disabled from the active NestJS app.
- The CRM UI no longer exposes storefront control concepts, SEO fields, homepage/category publishing controls, or storefront-facing labels.
- Branch operations are surfaced through `/branches` by reusing the existing location domain as the first migration-safe branch abstraction.
- Orders in the CRM are now framed as internal channels rather than storefront traffic.

This is a safe first step, not the end-state architecture. Legacy storefront columns, services, and schema artifacts still exist in the backend and database and must be removed through additive, migration-safe phases.

For the detailed inventory intelligence and notification platform design, including upload staging, stock ledger schema, propagation rules, and notification contracts, see `docs/inventory-intelligence-platform.md`.

## A. Revised system architecture

### Product position

BakeStack is an internal, multi-tenant bakery operations CRM. It is not a storefront platform. External websites, ordering pages, and public commerce live outside the system.

### Top-level domains

1. Tenant and bakery domain
   - `tenants`
   - `bakeries`
   - `branches`
   - tenant-level settings, billing state, plan limits, feature flags

2. Identity and access domain
   - internal users only
   - roles, permissions, branch access, staff status
   - branch-aware authorization for every operational write

3. Product master domain
   - categories
   - products
   - product variants
   - units of measure
   - allergens

4. Recipe and BOM domain
   - recipes
   - recipe items
   - yield tracking
   - cost rollups

5. Inventory domain
   - raw materials
   - stock batches
   - stock balances
   - stock movements
   - stock adjustments
   - wastage logs

6. Purchasing domain
   - suppliers
   - supplier items
   - purchase orders
   - goods receipts
   - purchase invoices

7. Customer CRM domain
   - customers
   - customer addresses
   - customer notes
   - repeat-order intelligence

8. Sales order domain
   - internal orders only
   - channels: walk-in, phone, WhatsApp, manual, reseller, B2B
   - order status history
   - order payments

9. Production domain
   - production plans
   - production plan items
   - production batches
   - production consumption
   - production wastage

10. Dispatch domain
    - dispatches
    - delivery assignments
    - route state
    - handoff tracking

11. Finance-lite domain
    - invoices
    - payments
    - expenses
    - payment methods

12. Workforce domain
    - tasks
    - task comments
    - shifts
    - notifications

13. Reporting and audit domain
    - audit logs
    - operational dashboards
    - read-model views
    - refresh jobs

### Architectural rules

- Multi-tenant isolation is mandatory.
- Every operational table carries `tenant_id`.
- Every branch-relevant table carries `branch_id`.
- All inventory mutations occur inside transactions and write immutable movement records.
- Order, production, dispatch, and finance state changes emit audit events and domain events.
- Public customer auth, public catalogue rendering, cart, and checkout are removed from the runtime path.

### Runtime shape

```mermaid
flowchart LR
  UI["CRM UI"] --> API["NestJS API"]
  API --> AUTH["Auth + RBAC + Branch Access"]
  API --> SALES["Sales Orders"]
  API --> PROD["Production"]
  API --> INV["Inventory"]
  API --> PUR["Purchasing"]
  API --> DISP["Dispatch"]
  API --> FIN["Finance-lite"]
  SALES --> OUTBOX["Outbox / Domain Events"]
  PROD --> OUTBOX
  INV --> OUTBOX
  DISP --> OUTBOX
  FIN --> OUTBOX
  OUTBOX --> NOTIFY["Notifications / Alerts"]
  OUTBOX --> AUDIT["Audit Log"]
  OUTBOX --> REPORTS["Read-model refresh"]
  API --> DB["PostgreSQL"]
  REPORTS --> DB
```

## B. Folder and module structure changes

### Target NestJS module layout

```text
src/modules/
  tenant/
  bakery/
  branch/
  access/
  catalog/
  recipe/
  inventory/
  purchasing/
  customer/
  sales-order/
  production/
  dispatch/
  finance/
  workforce/
  reporting/
  audit/
  notification/
  media/
  integrations/
  platform/
```

### Existing to target mapping

- `location` -> `branch`
- `menu` -> split into `catalog` and inventory read/use cases
- `order` -> `sales-order`
- `payment` -> `finance`
- `promotion` -> keep temporarily, then move under sales-order pricing or finance rules
- `analytics` -> `reporting`
- `outreach` and `pos` -> `integrations`
- `cart` -> delete

### Proposed package boundaries

- `tenant`
  - tenant resolution
  - bakery registration
  - subscription and feature flags

- `branch`
  - branch CRUD
  - kitchen metadata
  - branch calendars
  - branch-scoped routing defaults

- `access`
  - roles
  - permissions
  - branch assignments
  - authorization guards and decorators

- `catalog`
  - categories
  - products
  - variants
  - units
  - allergens

- `recipe`
  - BOM authoring
  - yield versions
  - recipe costing

- `inventory`
  - raw materials
  - stock ledger
  - transfers
  - adjustments
  - wastage

- `purchasing`
  - suppliers
  - supplier item mappings
  - purchase orders
  - receipts
  - vendor invoices

- `sales-order`
  - order capture
  - channel handling
  - status lifecycle
  - payment application

- `production`
  - demand planning
  - plan release
  - batch execution
  - material consumption

- `dispatch`
  - packing readiness
  - assignment
  - route status
  - handoff completion

- `finance`
  - invoices
  - payments
  - expenses
  - receivables snapshots

- `workforce`
  - tasks
  - comments
  - shifts
  - notifications

- `reporting`
  - dashboard queries
  - view refresh jobs
  - read-model APIs

### Legacy storefront code already removed or deactivated

- `src/app.module.ts`
  - `CartModule` removed from active imports
- `src/modules/order/public-order.controller.ts`
  - removed
- `src/modules/payment/public-payment.controller.ts`
  - removed
- `src/modules/location/location.controller.ts`
  - surfaced as `/branches`
- `src/modules/menu/product.controller.ts`
  - public menu endpoint removed
- `src/modules/bakery/bakery.controller.ts`
  - publish eligibility, publish, and unpublish endpoints removed
- CRM UI
  - storefront-only types, labels, SEO fields, homepage/category featuring controls, and storefront wording removed from active screens

### Legacy storefront code still present and scheduled for deprecation

- `src/modules/cart/**`
- `src/modules/order/order.service.ts`
  - `publicOrder` flow branches
- `src/modules/menu/menu.service.ts`
  - storefront projection logic
- `src/modules/bakery/bakery.service.ts`
  - publish and unpublish service logic
- `src/modules/identity-client/identity-client.service.ts`
  - publish eligibility integration call
- schema columns such as `isPublished`, `allowOnlineOrders`, `bannerUrl`

## C. Database schema changes

### Core schema principles

- UUID primary keys
- `tenant_id` on every operational table
- `branch_id` on branch-scoped tables
- `created_at`, `updated_at`, `created_by`, `updated_by`
- status and date indexes on workflow-heavy tables
- soft delete only for master/config data, not for operational events

### Target tables

#### Tenant and access

- `tenants`
- `bakeries`
- `branches`
- `users`
- `roles`
- `permissions`
- `role_permissions`
- `user_roles`
- `user_branch_access`
- `settings`

#### Product and recipe

- `categories`
- `products`
- `product_variants`
- `units_of_measure`
- `allergens`
- `product_allergens`
- `recipes`
- `recipe_items`

#### Inventory and procurement

- `raw_materials`
- `stock_batches`
- `stock_balances`
- `stock_movements`
- `stock_adjustments`
- `wastage_logs`
- `suppliers`
- `supplier_items`
- `purchase_orders`
- `purchase_order_items`
- `goods_receipts`
- `purchase_invoices`

#### Customer and order operations

- `customers`
- `customer_addresses`
- `customer_notes`
- `sales_orders`
- `sales_order_items`
- `order_payments`
- `order_status_history`

#### Production and dispatch

- `production_plans`
- `production_plan_items`
- `production_batches`
- `production_consumption`
- `production_wastage`
- `dispatches`
- `delivery_assignments`

#### Finance-lite and workforce

- `invoices`
- `payments`
- `expenses`
- `payment_methods`
- `tasks`
- `task_comments`
- `shifts`
- `notifications`
- `attachments`
- `audit_logs`

### Legacy schema to deprecate or rename

- drop tables:
  - `carts`
  - `cart_items`
  - `checkout_sessions`

- replace columns:
  - `bakeries.isPublished` -> remove after branch activation rules exist
  - `bakeries.bannerUrl` -> move to optional branding/media metadata if still needed
  - `bakery_settings.allowOnlineOrders` -> replace with internal order policy settings
  - `products.isPublished` -> replace with `status` or `is_orderable`
  - `product_location_availability.isPublished` -> replace with `is_orderable`

- rename business keys:
  - `bakeryId` -> `tenant_id` plus `bakery_id` where both are required
  - `locationId` -> `branch_id`
  - `orders` -> `sales_orders`
  - `order_items` -> `sales_order_items`

### Index strategy

- `(tenant_id, created_at DESC)` on high-volume tables
- `(tenant_id, branch_id, status)` on operational queues
- `(tenant_id, sku)` on product variants and raw materials
- `(tenant_id, supplier_id, created_at)` on purchasing tables
- `(tenant_id, customer_id, created_at)` on customer and order history
- partial indexes for active statuses where high-selectivity matters

### Reporting views

These views belong in the read-model database repo after the schema wave lands.

#### `vw_branch_daily_sales`

- grain: tenant + branch + order_date
- metrics:
  - order_count
  - gross_sales
  - discounts
  - net_sales
  - tax_total
  - average_order_value

#### `vw_low_stock_items`

- grain: tenant + branch + item
- metrics:
  - on_hand_qty
  - reserved_qty
  - reorder_level
  - shortage_qty
  - last_movement_at

#### `vw_pending_orders`

- grain: sales order
- filters:
  - not cancelled
  - not completed
- columns:
  - branch
  - channel
  - due_at
  - fulfillment_status
  - payment_status
  - production_required

#### `vw_production_vs_actual`

- grain: production batch
- metrics:
  - planned_qty
  - actual_qty
  - yield_variance
  - material_variance
  - wastage_qty

#### `vw_supplier_spend_summary`

- grain: tenant + supplier + month
- metrics:
  - po_count
  - received_value
  - invoiced_value
  - paid_value
  - outstanding_value

#### `vw_wastage_summary`

- grain: tenant + branch + item + day
- metrics:
  - wastage_qty
  - wastage_cost
  - reason_breakdown

#### `vw_customer_order_frequency`

- grain: customer
- metrics:
  - total_orders
  - last_order_at
  - average_days_between_orders
  - lifetime_value
  - preferred_channel

## D. API changes

### Remove or deprecate

- public catalogue endpoints
- public cart endpoints
- public checkout endpoints
- public payment session endpoints
- bakery publish and unpublish endpoints
- storefront settings endpoints

### Target internal API surface

#### Tenancy and access

- `GET /tenants/current`
- `GET /bakeries/current`
- `GET /branches`
- `POST /branches`
- `PATCH /branches/:id`
- `GET /roles`
- `GET /permissions`
- `POST /users/:id/branch-access`

#### Product and recipe

- `GET /catalog/categories`
- `POST /catalog/categories`
- `GET /catalog/products`
- `POST /catalog/products`
- `GET /catalog/products/:id/variants`
- `GET /recipes`
- `POST /recipes`
- `POST /recipes/:id/items`

#### Inventory and procurement

- `GET /inventory/raw-materials`
- `POST /inventory/raw-materials`
- `GET /inventory/stock-balances`
- `POST /inventory/movements`
- `POST /inventory/adjustments`
- `POST /inventory/transfers`
- `POST /inventory/wastage`
- `GET /purchasing/suppliers`
- `POST /purchasing/purchase-orders`
- `POST /purchasing/goods-receipts`

#### Customer and orders

- `GET /customers`
- `POST /customers`
- `POST /customers/:id/notes`
- `GET /sales-orders`
- `POST /sales-orders`
- `POST /sales-orders/:id/items`
- `POST /sales-orders/:id/confirm`
- `POST /sales-orders/:id/cancel`
- `POST /sales-orders/:id/payments`
- `GET /sales-orders/:id/status-history`

#### Production and dispatch

- `GET /production/plans`
- `POST /production/plans`
- `POST /production/plans/:id/release`
- `POST /production/batches`
- `POST /production/batches/:id/start`
- `POST /production/batches/:id/complete`
- `POST /dispatches`
- `POST /dispatches/:id/assign`
- `POST /dispatches/:id/mark-out-for-delivery`
- `POST /dispatches/:id/complete`

#### Finance-lite and reporting

- `GET /finance/invoices`
- `POST /finance/invoices`
- `POST /finance/payments`
- `GET /finance/expenses`
- `POST /finance/expenses`
- `GET /reports/dashboard`
- `GET /reports/branch-daily-sales`
- `GET /reports/low-stock`
- `GET /audit-logs`

### API behavior rules

- DTO validation on every input
- branch-aware authorization for every branch-scoped endpoint
- idempotency keys for financial and stock-changing writes
- transaction boundaries for order confirmation, stock movement, production completion, dispatch completion, and invoice/payment posting

## E. Migration strategy

### Phase 0: runtime containment

Completed in the current prototype baseline:

- remove public runtime entry points
- remove storefront UI surfaces
- route branch management through CRM-only flows

### Phase 1: additive schema foundation

- add `tenants`, `branches`, RBAC tables, `user_branch_access`
- introduce `sales_orders` and `sales_order_items`
- dual-write from current `orders` to new sales order tables
- add order channel and status history tables

### Phase 2: inventory and recipe backbone

- add raw materials, recipes, stock ledger, and purchasing tables
- backfill current product inventory into stock balances
- introduce movement-based inventory integrity checks

### Phase 3: production and dispatch

- add production plans, batches, consumption, wastage
- add dispatches and delivery assignments
- connect order demand to production plans

### Phase 4: finance-lite and reporting

- add invoices, expenses, payment methods
- add reporting views in the read-model repo
- refresh compatibility contract and DB CI

### Phase 5: storefront teardown

- stop dual-write
- migrate read paths fully to new domains
- drop `carts`, `cart_items`, `checkout_sessions`
- remove deprecated publish/order-online fields
- delete storefront service logic and schema columns

### Data migration notes

- `locations` become `branches`
- `orders` map into `sales_orders`
- `payments` remain, but are linked to invoices and sales orders rather than checkout-only flows
- `products.isPublished` must map to `status = active` or `is_orderable = true`
- `bakery_settings.allowOnlineOrders` must not be copied forward as-is

## F. Implementation roadmap

### Wave 1: CRM-only runtime and branch foundation

- finalize branch naming across backend code
- remove remaining public route handlers from compiled module graph
- add branch-aware guards and decorators
- ship branch management screen and API hardening

### Wave 2: sales order core

- rename order module to sales-order
- add internal order channels and status history
- add order source metadata
- split customer notes from internal notes

### Wave 3: recipe and inventory integrity

- introduce units, raw materials, recipes, stock movements
- implement transaction-safe stock reservation and consumption
- add stock adjustments, transfers, and wastage flows

### Wave 4: purchasing and supplier management

- add suppliers, purchase orders, receipts, supplier invoices
- wire goods receipt to stock batch creation

### Wave 5: production planning and dispatch

- add production plans derived from due orders
- add batch execution and actual yield tracking
- add dispatch assignments and completion lifecycle

### Wave 6: finance-lite and reporting

- add invoices, expenses, payment methods
- expose reporting APIs over DB read models
- implement alerting and dashboard widgets

### Wave 7: teardown and cleanup

- remove deprecated storefront schema and code
- regenerate API docs
- refresh DB compatibility manifest
- run end-to-end regression suite

## G. Production risks and safeguards

### Risks

- tenant leakage if branch and tenant filters are inconsistent
- stock corruption if writes occur outside serialized transaction boundaries
- hidden storefront logic still influencing product/order rules
- migration drift between backend schema and DB read-model repo
- finance mismatches if invoice and payment posting are not idempotent
- operational history loss if soft-delete is used on transactional records

### Safeguards

- enforce tenant and branch scoping in repository helpers, not only controllers
- use explicit transactions for:
  - order confirmation
  - production completion
  - stock transfers
  - goods receipt posting
  - invoice and payment application
- publish domain events through outbox for audit, notifications, and view refresh
- add invariant checks:
  - no negative stock without explicit override
  - no dispatch without packed or ready status
  - no invoice completion without line totals matching order totals
- add compatibility CI between backend migrations and DB read-model repo
- keep dual-run migrations until parity is proven in staging

## Order -> production -> dispatch -> invoicing flow

1. Sales order is created with tenant, branch, channel, due date, items, and payment terms.
2. Order confirmation reserves finished goods where available and records outstanding production demand where not available.
3. Production planning groups demand by branch, due window, and recipe.
4. Batch release allocates raw material requirements from stock batches.
5. Batch completion posts finished-goods stock and actual consumption and wastage.
6. Dispatch creation selects packed orders and assigns courier or pickup handoff.
7. Dispatch completion updates order fulfillment state and writes delivery proof metadata.
8. Invoice posting finalizes receivable state; payment application updates balances and audit history.

Every step writes:

- audit log
- status history
- outbox event
- reporting refresh signal when needed

## Seed strategy

- roles
  - owner
  - admin
  - branch_manager
  - production_manager
  - inventory_manager
  - dispatch_coordinator
  - finance_manager
  - support

- permissions
  - view/manage per domain
  - branch assignment permissions
  - finance approval permissions

- branches
  - head office
  - central kitchen
  - dispatch hub

- units
  - g, kg, ml, l, unit, tray, box, sheet, loaf

- statuses
  - order lifecycle
  - production lifecycle
  - dispatch lifecycle
  - purchase order lifecycle
  - invoice lifecycle

- reference data
  - allergens
  - payment methods
  - wastage reasons
  - expense categories

## Technical debt and migration risks

- current backend still has storefront-era flags embedded in bakery, product, and order logic
- the DB repo currently validates read models against migration `1716200000000`; the next schema wave will require a new compatibility manifest update
- `location` to `branch` is only an API-level rename today; the entity and schema rename still needs a dedicated migration
- current identity sync still references publish eligibility and published product counts; this contract must be replaced with CRM health and membership metadata

## Prototype exit criteria

The CRM-only refactor is ready for the next implementation step when all of the following are true:

- no public commerce routes are active
- all CRM screens speak in bakery operations language only
- branch-scoped access exists in backend authorization
- sales orders no longer depend on storefront publication logic
- inventory is movement-based and transaction-safe
- DB read-model views are refreshed from CRM operational tables only
