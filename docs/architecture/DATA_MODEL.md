# Data model and integrity design

## 1. Entity relationship overview

```mermaid
erDiagram
    VESSELS ||--o{ ASSETS : "has"
    ASSETS ||--o{ MAINTENANCE_PLANS : "maintained by"
    ASSETS ||--o{ ASSET_METERS : "meter readings"
    ASSETS ||--o{ WORK_ORDERS : "subject of"
    ASSETS ||--o{ MAINTENANCE_REQUESTS : "reported on"
    MAINTENANCE_PLANS ||--o{ WORK_ORDERS : "may generate"
    WORK_ORDERS ||--o{ WORK_ORDER_TASKS : "contains"
    WORK_ORDERS ||--o{ WORK_ORDER_LABOR : "records"
    WORK_ORDERS ||--o{ WORK_ORDER_PARTS : "uses"
    WORK_ORDERS ||--o{ WORK_ORDER_STATUS_HISTORY : "audit trail"
    WORK_ORDERS ||--o{ ATTACHMENTS : "evidence"
    INVENTORY_ITEMS ||--o{ STOCK_MOVEMENTS : "ledger"
    INVENTORY_ITEMS ||--o{ WORK_ORDER_PARTS : "issued as"
    WORK_ORDERS ||--o{ STOCK_MOVEMENTS : "linked reference"
    USERS ||--o{ WORK_ORDERS : "assigned / created / closed"
    USERS ||--o{ ASSET_METERS : "recorded by"
    USERS ||--o{ MAINTENANCE_REQUESTS : "requests"
    USERS ||--o{ STOCK_MOVEMENTS : "actor"
    USERS }o--o{ ROLES : "assigned"
    ROLES }o--o{ PERMISSIONS : "grants"
    USERS ||--o{ ACTIVITY_LOG : "causer"
    MAINTENANCE_REQUESTS ||--o| WORK_ORDERS : "converted to"

    VESSELS {
      bigint id PK
      string code UK
      string name
      text description
    }
    ASSETS {
      bigint id PK
      bigint vessel_id FK "nullable legacy compatibility"
      bigint yard_id FK
      bigint department_id FK
      bigint location_id FK
      bigint category_id FK
      bigint status_id FK
      bigint criticality_id FK
      string code UK
      string name
      string meter_type
      numeric current_meter "nullable; missing != 0"
      boolean is_active
    }
    MAINTENANCE_PLANS {
      bigint id PK
      bigint asset_id FK
      string code UK
      string name
      enum frequency_type "calendar|meter|dual"
      integer interval_value
      string interval_unit
      numeric meter_interval_hours "nullable"
      timestamp last_done_at "nullable baseline"
      numeric last_meter "nullable baseline"
      timestamp next_due_at "derived calendar due"
      string source_label
      boolean is_active
    }
    WORK_ORDERS {
      bigint id PK
      string number UK
      bigint asset_id FK
      bigint maintenance_plan_id FK
      bigint status_id FK
      bigint type_id FK
      bigint priority_id FK
      bigint assigned_to FK
      string approval_status "audit compatibility"
      timestamp actual_start
      timestamp actual_end
      timestamp submitted_at
      numeric actual_hours
      numeric actual_meter
      text completion_notes
      text return_reason
      bigint active_plan_key UK "nullable; set only while active"
      bigint closed_by FK
      bigint approved_by FK
      timestamp approved_at
      softDeletes deleted_at
    }
    INVENTORY_ITEMS {
      bigint id PK
      string sku UK
      string name
      string unit
      numeric current_stock
      numeric reorder_level
      boolean is_active
    }
    STOCK_MOVEMENTS {
      bigint id PK
      bigint inventory_item_id FK
      string type "receipt|issue|return|adjustment"
      numeric quantity "signed"
      string reference_type
      bigint reference_id
      bigint created_by FK
      timestamp moved_at
    }
    WORK_ORDER_PARTS {
      bigint id PK
      bigint work_order_id FK
      bigint inventory_item_id FK
      numeric quantity
      numeric unit_cost
    }
```

The live diagram source is above; the canonical schema is defined by the committed migrations under `database/migrations/`, including `2026_12_22_000001_add_level4_schema.php`.

## 2. Key constraints and invariants

- **Unique identifiers:** `vessels.code`, `assets.code`, `inventory_items.sku`, `work_orders.number`, `maintenance_plans.code`.
- **Required relationships:** plans and work orders reference assets; work-order tasks/labour/parts/status history reference work orders; movements reference inventory items and optionally a work order; roles use Spatie permission tables.
- **Numeric values and explicit units:** interval values/positive checks, non-negative stock, numeric actual hours/meter. Database CHECK constraints (PostgreSQL/MySQL only) are limited to: `maintenance_plans.interval_value > 0`, `meter_interval_hours IS NULL OR meter_interval_hours > 0`, `inventory_items.current_stock >= 0`, `work_order_parts.quantity > 0`, and `stock_movements.quantity <> 0`. Actual hours/meter positivity, lifecycle/frequency codes and other bounds are enforced by server validation, not by database CHECK constraints; SQLite relies on application validation and tests.
- **One active order per plan:** `work_orders.active_plan_key` stores the `maintenance_plan_id` while the order is Open/In progress/Submitted, else null. A unique index on this nullable column is allowed by PostgreSQL (multiple NULLs, one non-null plan id) and is cleared on closure. Combined with `lockForUpdate()` and transaction checks it prevents duplicate active orders even under concurrent requests.
- **Nullability:** `assets.current_meter`, `maintenance_plans.last_done_at`, `maintenance_plans.last_meter` and `meter_interval_hours` may be null; zero is never substituted for missing baseline data.
- **Check constraints (PostgreSQL/MySQL):** the five explicit constraints listed above; SQLite trusts application validation and tests. Lifecycle/frequency codes and non-negative actual values are application validation rules rather than database CHECK constraints.
- **Lifecycle:** status lookup codes are exactly `OPEN`, `IN_PROGRESS`, `SUBMITTED`, `CLOSED`. Only valid transitions are accepted on the server. Closed work orders are retained immutable history: direct mutating endpoints (`update`, task add/toggle, labour, parts, attachment upload/delete and work-order delete) return HTTP 409 for `CLOSED` records; repeat closure remains idempotent and returns success without changing baselines. A maintenance plan with an active work order (`OPEN`, `IN_PROGRESS`, `SUBMITTED`) cannot be soft-deleted.
- **Baseline ownership:** the plan's `last_done_at`, `last_meter` and `next_due_at` are owned by closure logic. Plan generation and work-order submission do not change baselines. On closure, baseline updates use the work order's `actual_end` date and `actual_meter` (hours), not the approval timestamp.
- **Stock ledger:** `inventory_items.current_stock` is updated atomically with a signed `stock_movements` row; `issue` is negative and a linked `work_order_parts` row is created. Insufficient stock rolls back the whole operation.
- **Meter history:** `asset_meters` stores cumulative readings with timestamp, recording user and notes; readings below the latest accepted reading are rejected unless a future approved correction workflow is introduced.
- **Audit:** Spatie activity log records attributable actions; `work_order_status_history` records from/to status, actor, notes/return reason and timestamp. No password/token is stored in audit records.

## 3. Transactions and concurrency

- **Work-order closure:** `DB::transaction` + `lockForUpdate()` locks the work order and related plan, re-validates submitted state and completion data, updates the status (idempotent if already Closed), clears `active_plan_key`, advances baselines from actual completion fields, creates status history, and records audit/stock updates together. Any failure rolls back the entire unit.
- **Work-order creation/generation:** transactional lock on the plan prevents a second active order; database unique constraint is the final backstop. A duplicate request returns a clear error and leaves the existing order intact.
- **Stock issue:** row lock on the inventory item, stock check, negative movement, part row and work-order total update occur in one transaction. No negative balance or partial write can persist.
- **Closure correction/limitation:** closed order baseline changes are not editable through normal UI; no approved reopen/correction workflow is implemented. This is documented rather than bypassing audit rules.

## 4. Migrations and repeatable seed data

- Committed migrations create the schema; `2026_12_22_000001_add_level4_schema.php` adds Level 4 fields and cross-dialect MySQL/PostgreSQL handling while keeping SQLite tests working.
- `DatabaseSeeder` runs in a transaction and `updateOrCreate`s synthetic records for exact counts: one vessel, ten assets, eight plans (3 calendar, 3 running-hour, 2 dual), six work orders across all lifecycle states, six inventory items (including one low-stock), and three users/roles. Review user passwords come from untracked `DEMO_*_PASSWORD` variables.
- Seed is intended for fresh/development databases (`php artisan migrate:fresh --seed` on an isolated environment). On 22 Dec 2026 the owner approved a backup-then-fresh-seed of the synthetic InfinityFree demo database after a verified full export; the live reset used a temporary token-protected script that self-deleted and restored the original server `.env`. Do not treat `db:seed` as a live schema upgrade without a backup and explicit approval.

## 5. Database dialect notes

| Environment | Database | Purpose |
|---|---|---|
| Docker Compose origin stack (primary Level 4 path) | PostgreSQL 17 (`postgres:17-alpine`) | Production-equivalent reproducible schema/tests; private network; persistent `postgres_data` volume. |
| Test suite locally | PostgreSQL 17 test database and SQLite in-memory | Initial release `7d5a71b`: 84/500 each; follow-up 23 Dec 2026: 88/537 each; final tag `v1.1.1-level4` (23 Dec 2026, MAN display rebrand migration test): **89 passed / 553 assertions** each. |
| Public demo link | InfinityFree MySQL/MariaDB shared hosting | Preserved existing link; Level 4 release deployed 22 Dec 2026 after backup/reset; follow-up and MAN display rebrand/migration deployed 23 Dec 2026 (external reader confirms MAN `/up`/`/login`; owner browser role check pending); not the PostgreSQL requirement path. |

PostgreSQL-specific raw expressions in `MaintenancePlan::scopeDue()` and migration check-constraint paths were verified by running the full feature suite against PostgreSQL 17, including due scope, dual counts, closure, duplicate active order, stock and viewer/technician permission tests.
