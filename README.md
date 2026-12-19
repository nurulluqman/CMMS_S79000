# AAB Shipyard CMMS

A working MVP of a shipyard Computerised Maintenance Management System (CMMS) built for the fictional **AAB Shipyard**. It covers asset registers, corrective and preventive maintenance, work-order execution, spare-parts inventory, reporting, role-based access control, master-data administration, and an audit trail.

The UI is branded for AAB Shipyard and is designed around real yard workflows: cranes, docks, pumps, compressors, welding machines, workshops, stores, trades, and maintenance crews.

---

## 1. Technology stack

| Layer | Local demo | Production target |
|---|---|---|
| Backend | Laravel 12 / PHP 8.4 | Laravel 12 / PHP 8.3+ |
| Frontend | React 19 + TypeScript + Inertia.js | Same |
| Styling | Tailwind CSS + Lucide icons | Same |
| Build | Vite | Vite |
| Database | SQLite (`database/database.sqlite`) | MySQL 8 |
| Cache / sessions | Database | File (InfinityFree) or Redis (VPS) |
| Queue | Database (sync for demo) | Sync (InfinityFree) or Redis (VPS) |
| Auth | Laravel session auth, Spatie Permission | Same |
| Audit | Spatie Activity Log v5 | Same |

> The repository uses SQLite so the demo runs without external services. The schema and application code are compatible with MySQL 8. See [Production notes](#11-production-notes).

---

## 2. Demo accounts

All accounts are created by the seeder. Public registration is disabled.

| Role | Email | Password | Landing page |
|---|---|---|---|
| **Super Admin** | `admin@aab.test` | `Admin@12345` | Dashboard |
| **Technician** (normal user) | `user@aab.test` | `User@12345` | My work orders |
| Yard Manager | `manager@aab.test` | `Password@123` | Dashboard |
| Maintenance Manager | `planner@aab.test` | `Password@123` | Dashboard |
| Supervisor | `supervisor@aab.test` | `Password@123` | Dashboard |
| Storekeeper | `storekeeper@aab.test` | `Password@123` | Inventory |
| Procurement Officer | `procurement@aab.test` | `Password@123` | Inventory |
| Auditor | `auditor@aab.test` | `Password@123` | Reports |

The login screen includes quick-fill buttons for the Admin and Technician accounts.

### Role-based redirects

- Super Admin, Yard Manager, Maintenance Manager, Supervisor → `/dashboard`
- Technician → `/work-orders`
- Storekeeper, Procurement Officer → `/inventory`
- Auditor → `/reports`

---

## 3. Quick start

### Requirements

- PHP 8.3 or newer with `pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`
- Composer 2
- Node.js 20+ and npm
- SQLite (bundled with PHP)

### Installation

```bash
# 1. Install PHP dependencies
composer install

# 2. Install frontend dependencies
#    --legacy-peer-deps is required by the Breeze React type packages
npm install --legacy-peer-deps

# 3. Environment
cp .env.example .env
php artisan key:generate

# 4. Create the SQLite database (if it does not exist)
touch database/database.sqlite

# 5. Schema + demo data
php artisan migrate:fresh --seed

# 6. Public storage link for work-order attachments
php artisan storage:link

# 7. Build assets (or use npm run dev)
npm run build

# 8. Start the application
php artisan serve
```

Open <http://127.0.0.1:8000> and sign in with one of the demo accounts.

### Current demo links

| Environment | URL | Notes |
|---|---|---|
| **Public demo (24/7)** | <https://cmms-s79000.infinityfree.me/login> | Hosted on InfinityFree shared hosting; laptop can be off and no `php artisan serve` is needed |
| Developer copy | <http://127.0.0.1:8001/login> | Local development on port `8001` |

> The public demo runs on InfinityFree's servers, so it stays available when this laptop is off. See **[INFINITYFREE.md](INFINITYFREE.md)** for the shared-hosting layout, update process, backups and limits. For a self-hosted VPS deployment with Docker, MySQL and Redis, see **[DEPLOYMENT.md](DEPLOYMENT.md)**.

For frontend hot reload during development:

```bash
npm run dev
# in a second terminal
php artisan serve
```

### Useful commands

```bash
php artisan migrate:fresh --seed   # reset demo data
php artisan test                   # run the automated test suite
npm run build                      # type-check + production asset build
php artisan optimize:clear         # clear config/route/view caches
```

---

## 4. What is included

### 4.1 Authentication and security

- Email/password login with **remember me**
- Show/hide password control
- Forgot-password and reset-password flows
- Login throttling (five failed attempts per minute per email/IP)
- Generic invalid-credentials message
- Inactive-account rejection
- Last-login timestamp
- Login/logout activity entries
- Public registration removed
- Session regeneration on login and logout

### 4.2 Role-based access control

Eight roles are seeded with permissions:

1. Super Admin
2. Yard Manager
3. Maintenance Manager
4. Supervisor
5. Technician
6. Storekeeper
7. Procurement Officer
8. Auditor

Permissions are enforced in three layers:

1. **Route middleware** — Spatie `permission:*` guards.
2. **Controller checks** — `abort_unless($user->can(...), 403)` for actions.
3. **UI checks** — `<Can>` / `useCan()` hide unavailable actions.

Technicians only see work orders where they are the assignee or supervisor. They also only see their own maintenance requests. Users with `work_orders.assign` (managers/supervisors) can see all work orders.

### 4.3 Dashboard

- Asset totals and operational count
- Open and overdue work orders
- Due preventive-maintenance plans
- Low-stock items
- Monthly downtime and cost
- Recent work orders
- PM plans due
- Low-stock list
- Status breakdown and six-month cost trend
- Technician dashboard is scoped to their own jobs

### 4.4 Assets

- Create, edit, view, deactivate/delete
- Yard, department, location, parent asset
- Category, status, criticality, meter type
- Manufacturer, model, serial number, purchase/warranty dates
- Meter readings and current meter value
- Linked work orders, PM plans and documents
- Open-work-order deletion guard

### 4.5 Work orders

- Create, edit, view and delete
- Auto-generated `WO-YYYYMMDD-####` numbers
- Corrective, preventive, emergency and inspection types
- Priority, status, asset and PM-plan links
- Technician and supervisor assignment
- Scheduled dates and downtime
- Task checklist with completion tracking
- Labour entries with trade, hours and rate
- Spare-part issue with automatic stock deduction and stock movement
- File attachments (photos/documents)
- Status workflow and status history
- Approval flow
- Automatic labour, parts and total cost calculation
- Overdue detection and filters

### 4.6 Preventive maintenance

- Calendar-based and meter-based plans
- Frequency, priority, estimated hours and instructions
- Next-due tracking
- Due-plan filter and dashboard alert
- Manual “Generate” action creates an approved preventive work order
- Duplicate open-work-order guard
- Plan edit and delete

### 4.7 Maintenance requests

- Technicians and other permitted users raise requests
- Asset, priority, department and description
- Manager/supervisor approval creates a corrective work order
- Rejection with status tracking
- Request-to-work-order link

### 4.8 Inventory

- Spare parts and consumables
- SKU, category, unit of measure, warehouse and bin location
- Current stock, reorder level, minimum/maximum stock
- Unit cost and stock valuation
- Low-stock indicator and filter
- Stock movements: receipt, issue, return, adjustment
- Insufficient-stock guard
- Movement history with user and timestamp
- Work-order part issues automatically create stock movements

### 4.9 Reports and export

- Date-range reporting
- Work orders by status and type
- Cost by asset
- MTTR and downtime
- PM compliance percentage
- Inventory value and low-stock count
- Overdue work-order list
- CSV exports for work orders, inventory and each master-data type

### 4.10 Settings and master data

Admin-only areas:

- **Users** — create, edit, assign roles, set yard/department, reset password, deactivate
- **Roles** — view the eight roles, create roles, edit permission sets
- **Master data** — 18 lookup types managed through one generic CRUD screen:
  yards, departments, locations, warehouses, suppliers, asset categories,
  asset statuses, criticalities, meter types, work-order types,
  work-order statuses, priorities, trades, failure codes, maintenance
  frequencies, inventory categories, units of measure, document categories
- **Audit log** — filter by search, event, user and date; inspect change properties
- **Settings** — `/settings` redirects to user administration

Master data supports parent relationships (e.g. department → yard), sort order, active flags, supplier contact metadata, CSV export, and reference checks that prevent deleting records that are in use.

### 4.11 Audit trail

Spatie Activity Log records:

- Logins and logouts
- Asset create/update/delete
- Work-order create/update/delete
- Maintenance-plan create/update/delete
- Maintenance-request create/update
- Inventory item changes
- User account changes
- Master-data changes

The audit page is visible to Super Admin, Yard Manager (read-only users view) and Auditor, subject to permissions.

### 4.12 Profile

- Update name/email
- Change password
- Delete own account (Breeze default)
- Branded authenticated layout

---

## 5. RBAC matrix

Legend: **✓** = allowed, **V** = view only, **—** = no access.

| Capability | Super Admin | Yard Manager | Maintenance Manager | Supervisor | Technician | Storekeeper | Procurement | Auditor |
|---|---|---|---|---|---|---|---|---|
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Assets | ✓ | V + update | ✓ | ✓ | V | V | V | V |
| Work orders | ✓ | V + approve/assign/close | ✓ | ✓ | V + update assigned | V | V | V |
| Maintenance requests | ✓ | V + approve | ✓ | ✓ | V + create own | — | — | V |
| PM plans | ✓ | V + generate | ✓ | ✓ | V | — | — | V |
| Inventory | ✓ | V | V | V | V | ✓ | V + adjust | V |
| Reports | ✓ | ✓ + export | ✓ + export | V | — | ✓ + export | ✓ + export | ✓ + export |
| Users | ✓ | V | — | — | — | — | — | — |
| Roles | ✓ | — | — | — | — | — | — | — |
| Master data | ✓ | V | V | — | — | V | V | — |
| Audit log | ✓ | V | — | — | — | — | — | V |

The authoritative matrix is in `database/seeders/RolePermissionSeeder.php`. Permission sets are editable from **Settings → Roles**.

---

## 6. Data model (ERD)

```mermaid
erDiagram
    USERS ||--o{ ASSETS : "created/updated"
    USERS ||--o{ WORK_ORDERS : "assigned/supervises"
    USERS ||--o{ WORK_ORDER_LABOR : "records"
    USERS ||--o{ STOCK_MOVEMENTS : "moves"
    USERS }o--|| LOOKUPS : "yard/department"

    LOOKUPS ||--o{ LOOKUPS : "parent"
    LOOKUPS ||--o{ ASSETS : "category/status/criticality/location"
    LOOKUPS ||--o{ INVENTORY_ITEMS : "category/uom/warehouse"
    LOOKUPS ||--o{ WORK_ORDERS : "type/status/priority"
    LOOKUPS ||--o{ MAINTENANCE_PLANS : "priority"
    LOOKUPS ||--o{ MAINTENANCE_REQUESTS : "priority/department"

    ASSETS ||--o{ ASSET_METERS : "readings"
    ASSETS ||--o{ ASSETS : "parent"
    ASSETS ||--o{ WORK_ORDERS : "maintained by"
    ASSETS ||--o{ MAINTENANCE_PLANS : "planned for"
    ASSETS ||--o{ MAINTENANCE_REQUESTS : "reported on"
    ASSETS ||--o{ DOCUMENTS : "documentable"

    MAINTENANCE_PLANS ||--o{ WORK_ORDERS : "generates"
    MAINTENANCE_REQUESTS ||--o| WORK_ORDERS : "converted to"

    WORK_ORDERS ||--o{ WORK_ORDER_TASKS : "checklist"
    WORK_ORDERS ||--o{ WORK_ORDER_LABOR : "labour"
    WORK_ORDERS ||--o{ WORK_ORDER_PARTS : "parts"
    WORK_ORDERS ||--o{ WORK_ORDER_ATTACHMENTS : "files"
    WORK_ORDERS ||--o{ WORK_ORDER_STATUS_HISTORY : "status trail"

    INVENTORY_ITEMS ||--o{ STOCK_MOVEMENTS : "stock ledger"
    INVENTORY_ITEMS ||--o{ WORK_ORDER_PARTS : "issued as"

    ROLES ||--o{ MODEL_HAS_ROLES : "assigned"
    USERS ||--o{ MODEL_HAS_ROLES : "has"
    ROLES ||--o{ ROLE_HAS_PERMISSIONS : "granted"
    PERMISSIONS ||--o{ ROLE_HAS_PERMISSIONS : "in"

    USERS ||--o{ ACTIVITY_LOG : "causer"
```

### Key tables

- `users` — profile, yard/department, active flag, last login
- `lookups` — universal master-data table (`type`, `code`, `name`, `parent_id`, `meta`, `is_active`, `is_system`)
- `assets` — equipment register and meter configuration
- `asset_meters` — meter-reading history
- `inventory_items` — stock master with reorder rules and valuation
- `stock_movements` — immutable stock ledger
- `maintenance_plans` — recurring calendar/meter schedules
- `maintenance_requests` — fault/request intake and approval
- `work_orders` — job header, costs, assignment, dates
- `work_order_tasks`, `work_order_labor`, `work_order_parts`, `work_order_attachments`, `work_order_status_history`
- `documents` — polymorphic document records
- `settings` — application settings
- `activity_log` — Spatie audit trail
- Spatie permission tables — roles, permissions, pivots

---

## 7. User guide

### Administrator

1. Sign in as `admin@aab.test`.
2. Use **Dashboard** for yard KPIs.
3. Create master data under **Settings → Master Data** (for example, a new trade or supplier).
4. Create users under **Settings → Users**, assign roles and a yard/department.
5. Adjust role permissions under **Settings → Roles**.
6. Review all changes under **Settings → Audit Log**.
7. Export work-order or inventory CSV from **Reports**.

### Maintenance manager / supervisor

1. Review due PM plans under **PM Plans**.
2. Click **Generate** to create an approved preventive work order.
3. Approve pending maintenance requests from **Requests**.
4. Create and assign work orders.
5. Open a work order to add tasks, labour, parts and attachments.
6. Move the job through statuses and close it when complete.

### Technician

1. Sign in as `user@aab.test`.
2. The work-order list only shows jobs assigned to you or supervised by you.
3. Open a job to complete tasks, add labour/parts and upload photos.
4. Raise a fault through **Requests → New request**.
5. View assets and stock levels read-only.

### Storekeeper

1. Sign in as `storekeeper@aab.test`.
2. Review low-stock items on **Inventory**.
3. Add items, record receipts/issues/adjustments.
4. Export inventory CSV from **Reports**.

### Auditor

1. Sign in as `auditor@aab.test`.
2. Review reports and CSV exports.
3. Review the audit trail for logins and data changes.

---

## 8. Project structure

```
app/
  Http/Controllers/          Dashboard, assets, work orders, PM, inventory, reports
  Http/Controllers/Settings/ Users, roles, master data, audit
  Http/Middleware/           Active-user guard
  Models/                    Eloquent models, relationships, activity logging
  Policies-free RBAC         Route + controller permission checks
config/
  master_data.php            Master-data type registry and reference checks
database/
  migrations/                Full schema
  seeders/                   Roles, users, lookups, assets, WOs, PM, inventory
resources/js/
  Pages/                     Inertia page components
  Components/forms/          Asset, work-order, PM, inventory, user forms
  Components/ui.tsx          Shared UI primitives
  Layouts/                   Branded authenticated layout
routes/
  web.php                    Application routes and permission middleware
  auth.php                   Breeze auth routes (registration removed)
tests/Feature/               Authentication, RBAC, CRUD, workflow, reports, audit
```

---

## 9. Automated tests

The suite covers:

- Authentication, redirects and inactive-account rejection
- Technician work-order and request scoping
- Admin-only route protection
- Asset CRUD and meter readings
- Work-order creation, tasks, labour, parts, status flow and approval
- Inventory receipts, issues, low stock and insufficient-stock guard
- PM plan generation, duplicate guard, update and delete
- Master-data CRUD, CSV export, parent validation and reference protection
- User/role administration and Super Admin protection
- Reports rendering and CSV exports
- Audit-log creation and access
- Dashboard KPI rendering

Run:

```bash
php artisan test
```

Current result: **65 tests, 283 assertions, all passing**.

The UI was also smoke-tested with a headless browser across every route and through the main CRUD/work-order flows.

---

## 10. Assumptions

- Single-tenant deployment for AAB Shipyard; yard/department fields are ready for multi-yard expansion.
- Local demo uses SQLite; production is expected to use MySQL 8 and Redis.
- Work-order numbers use the server date, not a yard-specific sequence.
- PM generation is manual from the PM Plans screen. A scheduled generator can be added later.
- Times are stored in the application timezone (default `UTC` in `.env`; adjust for the yard).
- Email is logged to `storage/logs/laravel.log` in the demo (`MAIL_MAILER=log`).
- File attachments are limited to 10 MB and stored on the `public` disk.
- The Technician role can update assigned jobs but cannot create new work orders.
- Master-data deletion is blocked when records are referenced; deactivate instead.
- The audit log is append-only from the application UI; no edit/delete actions are exposed.

---

## 11. Production notes

### 24/7 public deployment (InfinityFree shared hosting)

The current public link is **<https://cmms-s79000.infinityfree.me/login>**, hosted on InfinityFree free shared hosting. It stays online when the laptop is off and does not need `php artisan serve` or a tunnel. The app runs from `htdocs` with root `.htaccess` rewrites to `public/` and `/storage`, production Composer dependencies + Vite build, file sessions/cache, sync queue and MySQL 8.

Free hosting limitations: no SSH/cron/queue/Redis/symlinks, daily hit/CPU/inode limits, and no uptime SLA. Updates are uploaded via FTP and database changes are imported via phpMyAdmin. See **[INFINITYFREE.md](INFINITYFREE.md)** for the full layout, update steps, backups and limits.

### 24/7 public deployment (VPS + Docker)

For a self-hosted public link with Redis, queue workers, scheduler and a controlled environment, deploy the included Docker stack to an always-on VPS. It runs the app with FrankenPHP (PHP 8.4 + Caddy automatic HTTPS), MySQL 8.4, Redis, a queue worker and the scheduler; `php artisan serve` and Cloudflare Quick Tunnel are not used.

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full step-by-step guide (VPS setup, domain/DNS, secrets, first deploy, seeding, updates, backups and troubleshooting). The short version on an Ubuntu VPS with Docker installed:

```bash
git clone https://github.com/nurulluqman/CMMS_S79000.git /opt/aab-cmms
cd /opt/aab-cmms
cp .env.production.example .env   # set APP_URL, DB/Redis passwords
docker compose build app
docker compose run --rm --no-deps app php artisan key:generate --show   # paste into APP_KEY
docker compose up -d --build
docker compose exec app php artisan db:seed --force   # first deploy only (demo data)
```

The stack uses persistent Docker volumes for MySQL, Redis, uploaded attachments and Caddy certificates, and `restart: unless-stopped` so it comes back after a VPS reboot.

### MySQL 8

Update `.env`:

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=https://cmms.example.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=aab_cmms
DB_USERNAME=aab_cmms
DB_PASSWORD=change-me

CACHE_STORE=redis
SESSION_DRIVER=redis
QUEUE_CONNECTION=redis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
```

Then:

```bash
php artisan migrate --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
npm run build
```

### Cloudflare Tunnel / reverse proxy

Trusted proxies are configured through `TRUSTED_PROXIES` (see `config/trustedproxy.php`); forwarded headers are ignored when it is empty, so direct public requests cannot spoof `X-Forwarded-*` headers.

- **Local Cloudflare Quick Tunnel:** `TRUSTED_PROXIES=127.0.0.1`
- **Direct VPS with FrankenPHP/Caddy (Docker):** leave empty
- **Behind a reverse proxy/CDN:** list its IPs/CIDRs, or `*` only when the app cannot be reached directly

When running two local copies (for example a developer copy and a public demo), give each copy its own `APP_URL` and `SESSION_COOKIE` so sessions do not collide on `127.0.0.1`:

```dotenv
# Developer copy
APP_URL=http://127.0.0.1:8001
SESSION_COOKIE=aab_cmms_dev

# Public copy (local Cloudflare Quick Tunnel)
APP_URL=https://your-tunnel.trycloudflare.com
SESSION_COOKIE=aab_cmms_public
TRUSTED_PROXIES=127.0.0.1
```

### Before go-live

- Change every demo password.
- Configure a real SMTP provider and `MAIL_FROM_ADDRESS`.
- Put the app behind HTTPS.
- Run `php artisan queue:work` (or Supervisor) for queued mail.
- Configure backups for MySQL and `storage/app/public`.
- Restrict direct database access.
- Set `APP_DEBUG=false`.
- Add monitoring and log rotation.
- Consider a scheduled PM generator and notification jobs.
- Review the seeded demo data and remove or replace it.

---

## 12. Deferred scope

The following were intentionally left out of the MVP:

- Permit-to-work and isolation certificates
- Contractor management
- Procurement / purchase orders / goods receiving
- Client portal
- Offline PWA / mobile app
- ERP or accounting integration
- Advanced analytics / BI
- Multi-language UI
- Email/SMS notification templates
- Scheduled automatic PM generation
- Barcode/QR scanning workflows (asset QR code display exists)

These can be layered onto the existing schema and permission model.
