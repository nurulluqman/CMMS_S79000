# Requirements, maritime scenario and traceability

## 1. Fictional vessel and boundary (C1)

**Vessel:** `MV AAB Cendekia` (identifier `AAB-TV-01`) — a wholly fictional training/maintenance vessel created for MNA4003. It does not represent an actual UMT vessel, real ship, manufacturer approval or classification-society maintenance plan.

**Illustrative machinery arrangement (synthetic):** two main-engine propulsion units, two reduction gearboxes, generator sets, bilge and fire pumps, steering hydraulic unit, sea-water cooling pump and compressed-air compressor. The ten seeded assets (`AST-001` … `AST-010`) have synthetic codes, subsystem/location fields, criticality and active service status. Running-hour meters are recorded only for rotating/metered assets; current meter readings and planned baselines are synthetic.

**Maintenance boundary:** planned maintenance of the ten machinery/auxiliary assets, including calendar inspections, running-hour services and dual-trigger services; work-order execution from open to closed; spare stock issue and reorder visibility; role-controlled viewing, reporting and audit history.

**Exclusions:** hull/structural class surveys, statutory surveys, real manufacturer intervals, real serial numbers, real crew data, condition monitoring/predictive maintenance, procurement finance, meter rollover/replacement correction workflow and a public Cloudflare hostname whose domain/token is not available in this environment.

**Maritime relevance:** The project records a planned-maintenance boundary and history-model discipline informed by the IMO ISM Code context and AMSA planned-maintenance notice [M1, M2]. These sources provide context only; all software intervals/defaults are synthetic teaching rules, not manufacturer or class approval.

**Assumptions justified:**
- Equipment criticality prioritises propulsion, steering, power generation, cooling and fire/bilge safety systems; maintenance overdue is visible on dashboard/reports.
- Synthetic demo data is clearly labelled (`Synthetic teaching scenario`) and no fabricated manufacturer approval or real serial is used.
- Calendar dates use `Asia/Kuala_Lumpur`; hours are numeric hours; missing data is never zero.
- Demonstration accounts are synthetic and their passwords are supplied through private/untracked configuration, not the repository or report.

### Roles and problem each solves

| Role | User problem solved | Permitted boundary |
|---|---|---|
| Chief Engineer | Needs to manage plans/assignments, review submitted evidence, return work with a reason, close orders and review history/audit. | All management/lifecycle/closure/report permissions; holds `work_orders.close`. |
| Technician | Needs to see assigned work, record progress/labour/parts, submit completion evidence, and return after a Chief Engineer's correction. | Read assigned/supervised work orders, update permitted work-order fields, start/submit, record permitted spare usage; cannot close or administer. |
| Viewer | Needs read-only visibility of authorised screens/reports without altering records. | Read screens/reports including all maintenance requests; no create/edit/submit/return/close. |

## 2. Testable requirements and traceability

| ID | Requirement (checkable) | Implementation | Automated/other evidence |
|---|---|---|---|
| R01 | Seed exactly one fictional vessel, ten assets, eight plans (3 calendar, 3 running-hour, 2 dual), six work orders across all four lifecycle states, six spare items and three users/roles. | `database/seeders/DatabaseSeeder.php`, `RolePermissionSeeder.php` | `Level4AlignmentTest` (counts, distribution, source labels); PG/SQLite runs |
| R02 | Roles are exactly Chief Engineer, Technician, Viewer; only Chief Engineer closes. | `RolePermissionSeeder.php`, `RoleController.php` | `Level4AlignmentTest::test_only_chief_engineer_holds_close_permission`, settings tests |
| R03 | Calendar due date = completion baseline + interval days; equality Due; day after Overdue; timezone KL. | `MaintenancePlan::dueState/scopeDue`, `config/app.php` | `DueEngineTest` TC01–TC03, timezone test |
| R04 | Running-hour threshold = baseline hours + interval; equality Due; below Not due; above Overdue. | `MaintenancePlan::dueState` | `DueEngineTest` TC04 (1200+250=1450) |
| R05 | Dual plan is due when date OR hours reaches threshold; explain trigger; one plan counted once. | `MaintenancePlan::dueState`, `scopeDue` | `DueEngineTest` TC05/TC06, dual overdue, scope count test |
| R06 | Missing applicable baseline blocks active plan creation/activation with field errors; zero is never a substitute. | `MaintenancePlanController::validated`, `MaintenancePlan` saving guard | `DueEngineTest::test_active_plan_creation_requires_applicable_baselines` |
| R07 | Missing current meter shows Incomplete hours warning while preserving known Due/Overdue calendar result. | `MaintenancePlan::dueState` warnings/triggers, UI/dashboard | `DueEngineTest::test_missing_current_meter_reports_incomplete_and_preserves_calendar_due_trigger`; seeded incomplete demonstration |
| R08 | Lifecycle only Open→In progress→Submitted→Closed; Chief can return Submitted→In progress only with a reason; direct Open→Closed rejected; closed orders reject direct mutations/deletion, and plans with active orders cannot be deleted. | `WorkOrderController::updateStatus` and mutation guards, `MaintenancePlanController::destroy`, routes | `WorkOrderLifecycleTest` lifecycle/TC12–TC15 plus closed-record tests; `MaintenancePlanTest::test_plan_with_active_work_order_cannot_be_deleted` |
| R09 | Technician/Viewer cannot close or mutate forbidden records through direct endpoints; server enforces. | Permission middleware, controller `ensureCanView`/`ensureMutable` checks, `canSeeAllWorkOrders` scoping | `WorkOrderLifecycleTest` viewer/closed tests; AccessControl tests; PG/SQLite |
| R10 | Opening/submitting/generating/returning leaves baseline unchanged; closure advances baseline from actual completion date/meter; repeated close is idempotent. | `WorkOrderController::updateStatus` transaction/lock; `MaintenancePlan` saving | `WorkOrderLifecycleTest` full lifecycle + TC10 dual test |
| R11 | At most one active order per plan, including direct creation and generation requests. | `WorkOrderController` lock/check, unique `active_plan_key`, migration | `WorkOrderLifecycleTest::test_duplicate_active_work_order_for_same_plan_is_blocked`, `Level4AlignmentTest` |
| R12 | Spare stock movements are signed; issue deducts once atomically; insufficient stock rejects with no partial records. | `InventoryController`, `WorkOrderController::addPart`, `InventoryItem` lock | `WorkOrderLifecycleTest` TC16 atomic test; `InventoryTest` |
| R13 | Cumulative meter decrease is rejected unless an approved correction workflow exists; currently rejected with validation error. | `AssetController::addMeter` | `WorkOrderLifecycleTest::test_meter_reading_decrease_is_rejected...` |
| R14 | Dashboard/report counts use lifecycle closure and due engine consistently; CSV exports include status/actuals and no double-count. | `DashboardController`, `ReportController` | `DashboardTest`, `ReportTest`, `DueEngineTest` scope; seeded demo counts |
| R15 | PostgreSQL/Docker reproducible path with persistent volume, health checks, migrations and seed; optional Cloudflare Tunnel path; backup/restore scripts; clean-checkout key command independent of host vendor. | `compose.yaml`, `Dockerfile`, `scripts/*`, docs | Docker build/up, PG migrations/seed, PG tests, restore drill PASS |
| R16 | Public demo link remains available/unchanged as specified; credentials are not committed. | InfinityFree deployment docs/config unchanged; `config/demo.php` reads `DEMO_*_PASSWORD` | Live backup + Level 4 deploy + owner browser smoke check PASS 22 Dec 2026 (`/up`, `/login`, Chief Engineer dashboard, `/.env` 404; see TC20); secret grep and untracked `.env` policy |
| R17 | AI assistance is bounded, evidenced by skill, two roles, read-only MCP and six decision records. | `AGENTS.md`, `.agents/skills/...`, `docs/ai/*` | This evidence package |
| R18 | Application is usable: clear validation feedback, lifecycle controls, due warnings, responsive layout and user guide. | Inertia/React pages, `resources/js/*`, `docs/report/USER_GUIDE.md` | `npm run build`; user guide; local HTTP checks |

## 3. Demo accounts

| Email | Role | Landing page | Password handling |
|---|---|---|---|
| `admin@aab.test` | Chief Engineer | Dashboard | Supplied via untracked `DEMO_CHIEF_PASSWORD`; provided to lecturer through the approved private channel only. |
| `user@aab.test` | Technician | Work orders | Supplied via untracked `DEMO_TECHNICIAN_PASSWORD`; private channel only. |
| `viewer@aab.test` | Viewer | Dashboard | Supplied via untracked `DEMO_VIEWER_PASSWORD`; private channel only. |

The seeder refuses to run without all three `DEMO_*_PASSWORD` values. On 22 Dec 2026 the owner approved a backup-then-fresh-seed of the synthetic live InfinityFree demo database; the original server `.env` was restored afterward and no password is stored in tracked files.

## 4. Known constraints/limitations

- Live public link currently remains on InfinityFree/MySQL (Level 4 release deployed and browser-verified 22 Dec 2026); switching the public URL to the PostgreSQL/Cloudflare origin route requires owner hosting/domain/credentials and would be a separate deployment step, not a code change.
- Month/year intervals and end-of-month behaviour use Carbon date arithmetic; manual fixed examples use integer days.
- Meter rollover/replacement correction is intentionally not implemented; decreases are rejected.
- Closed work orders are retained as immutable history (direct mutation endpoints return HTTP 409); no approved correction/reopen workflow is implemented. Plans with an active work order cannot be soft-deleted.
- Cloudflare hostname/tunnel setup was verified only as documentation/configuration; live publication remains an external owner action.
- InfinityFree was deployed via owner FTP access after a verified full backup + approved reset; live smoke checks passed in the owner's browser, while plain agent HTTP fetches hit the provider's JavaScript challenge/TLS filtering. See `docs/testing/TEST_RUN_2026-12-22.md` §7.
