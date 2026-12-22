# AI decision records

All records are for the MNA4003 AAB Shipyard CMMS work on **22 December 2026** (Asia/Kuala_Lumpur / UTC). Base repository commit before this batch: `adf34e7` on `main`. Released as `v1.0.0-level4` at `7d5a71bb98d168567837087c5a47fa92c5a3f3fb`, pushed to `git@github.com:nurulluqman/CMMS_S79000.git` (22 December 2026); paths below refer to the released tree.

Each record distinguishes the AI suggestion, the review performed, the accepted change and the observed verification. No AI output was accepted without checking against the manual, code or tests.

---

## AI-01 — Replace legacy roles/statuses with the manual's exact Level 4 model

- **Role/context:** Read-only audit then bounded implementation; inputs were the manual pages 2–8 and rubric C1/C3/C6, plus existing seeders/controllers/UI.
- **Finding / AI suggestion:** The existing application used legacy roles (`Super Admin`, `Yard Manager`, multiple others), legacy approval/status assumptions and a test quick-fill panel showing demo passwords. Replace with exactly `Chief Engineer`, `Technician`, `Viewer`; lifecycle `OPEN`, `IN_PROGRESS`, `SUBMITTED`, `CLOSED`; seed 1 vessel, 10 assets, 8 plans (3 calendar, 3 running-hour, 2 dual), 6 work orders across all four states, 6 inventory items and 3 users. Remove the Login page quick-fill and use synthetic source labels.
- **Review before acceptance:** Checked the manual seed cardinality (page 3), control table (page 8) and rubric C1/C3. Checked that routes/permissions still referenced removed roles (`RoleController` special case) and that role permission tests would need updating.
- **Accepted changes:** `database/seeders/RolePermissionSeeder.php`, `database/seeders/DatabaseSeeder.php`, `resources/js/Pages/Auth/Login.tsx`, `app/Http/Controllers/RoleController.php`, role/seed tests. Viewer is read-only, Technician lacks close/approval powers, Chief Engineer holds all permissions including `work_orders.close`.
- **Verification / observed:** `Level4AlignmentTest` seeds exact counts and confirms only Chief Engineer has close permission; full suites pass on SQLite and PostgreSQL (see test evidence). No live database was reset as part of this code change; a separate owner-approved InfinityFree backup/deploy/reset is recorded under AI-06 update below.
- **Limitation:** The live public link still uses the separate InfinityFree MySQL database; updating it requires deployment access, a verified backup and an explicit owner-approved migration/seed plan, not a silent destructive reset.

---

## AI-02 — Due-engine boundaries, OR logic, timezone and missing data

- **Role/context:** Skill-guided review using `.agents/skills/cmms-schedule-review/SKILL.md`; inputs manual page 7 examples and skeleton `MaintenancePlan` model.
- **Suggestion:** Implement calendar due dates with Asia/Kuala_Lumpur day boundaries; running-hour thresholds; dual plans due when either trigger reaches threshold; equality = Due; exceeding = Overdue; missing baseline rejected for active plans; missing current meter shows Incomplete while preserving a due/overdue calendar trigger; never use zero as a substitute for missing data. Track trigger states and warnings for UI.
- **Review:** Checked manual TC01–TC06 examples and edge cases. During implementation, a test for activating a dual plan with one missing applicable baseline initially failed because the validator returned only the first error. The controller validation was corrected to collect both baseline field errors, and the test was rerun.
- **Accepted changes:** `app/Models/MaintenancePlan.php`, `app/Http/Controllers/MaintenancePlanController.php`, `config/app.php` default timezone, `tests/Feature/DueEngineTest.php` aligned to manual values (baseline 1 Nov 2026 + 30 days; 1200 + 250 = 1450; dual triggers).
- **Verification / observed:** TC01–TC06 and dual-overdue/missing-meter cases pass on SQLite and PostgreSQL; `test_application_timezone_is_kuala_lumpur` passes. Tests assert equality and day-after behaviour and that a dual plan with both triggers reached is counted once by `MaintenancePlan::due()`.
- **Limitation:** Month/year calendar intervals use Carbon semantics; end-of-month behaviour is documented rather than treated as fixed 30 days. Meter rollover/replacement correction is not implemented; unexplained decreases are rejected (documented limitation).

---

## AI-03 — PostgreSQL portability and test failures discovered on running PostgreSQL

- **Role/context:** Bounded implementer verifying the Docker/PostgreSQL path; inputs `compose.yaml`, migration, seeders and existing feature tests.
- **Suggestion:** Switch Compose primary database from MySQL 8.4 to PostgreSQL 17 (persistent named volume, health check, private service network), install `pdo_pgsql` in the PHP image, add a migration for Level 4 fields/constraints, and run the full feature suite against a separate PostgreSQL test database.
- **Review and correction:** The first PostgreSQL run exposed two real portability problems in tests: `MaintenancePlanTest` and `WorkOrderFlowTest` hard-coded `asset_id => 1`, and `WorkOrderFlowTest` selected the first assigned work order without filtering for `OPEN` (PostgreSQL returned a different physical order). These were test defects, not business-logic defects. Tests were corrected to resolve assets by stable code (`AST-001`) and select an `OPEN` assigned work order deterministically.
- **Accepted changes:** `compose.yaml`, `Dockerfile`, `database/migrations/2026_12_22_000001_add_level4_schema.php`, tests fixes in `tests/Feature/MaintenancePlanTest.php` and `tests/Feature/WorkOrderFlowTest.php`.
- **Verification / observed:** Docker Compose build and start succeeded with `postgres:17-alpine` and `redis:7-alpine`; migrations and seed ran; full PostgreSQL suite: **84 passed (500 assertions)** after correction. SQLite suite: **84 passed (500 assertions)**.
- **Limitation:** Compose `cloudflared` profile uses `cloudflare/cloudflared:latest`; image digest should be pinned after the final approved tunnel pull/deployment.

---

## AI-04 — Server-enforced lifecycle and atomic closure

- **Role/context:** Bounded implementer following manual pages 8–9 and rubric C3/C6; inputs `WorkOrderController`, routes, `WorkOrder` model and frontend work-order page.
- **Suggestion:** Enforce exact transitions on the server: Open→In progress (assigned Technician/Chief), In progress→Submitted with actual completion fields/evidence, Submitted→In progress only by Chief Engineer with required return reason, Submitted→Closed only by Chief Engineer. Remove the legacy `/approve` route/flow. On closure validate current state again, use a database transaction and row lock, advance plan baseline from actual completion date/meter, write status history/audit fields, and make repeated closure idempotent. Prevent duplicate active orders with lock + database unique `active_plan_key`. Update frontend to show lifecycle controls instead of a status dropdown or Approve button.
- **Review:** Checked role checks on direct requests, not just UI; confirmed Technician cannot skip to Closed; checked repeated closure does not move baseline twice; checked maintenance-request approval now creates `OPEN` (not legacy `APPROVED`) and added a test for it.
- **Accepted changes:** `app/Http/Controllers/WorkOrderController.php`, `app/Models/WorkOrder.php`, `routes/web.php`, `resources/js/Pages/WorkOrders/Show.tsx` and related form/list types, `app/Http/Controllers/MaintenanceRequestController.php`, `tests/Feature/WorkOrderLifecycleTest.php`.
- **Verification / observed:** TC09–TC15 automated tests pass on SQLite and PostgreSQL; frontend `npm run build` succeeded; the added maintenance-request test passes.
- **Limitation:** Closed records have no separate reopen/correction workflow implemented; the manual says only an approved workflow should change a closed record, so this is documented as a limitation (closed orders are retained history).

---

## AI-05 — Stock integrity, signed movements and meter decrease rejection

- **Role/context:** Bounded implementer reviewing `InventoryController`, `WorkOrderController::addPart`, `AssetController` meter recording and tests.
- **Suggestion:** Record stock receipts/returns as positive and issue as a negative signed movement; lock the inventory row and work-order/part transaction; reject issue when stock is insufficient without changing any stock, part or movement row. Reject cumulative meter reading decreases (no silent decrease). Return 404/validation errors clearly.
- **Review:** Checked manual actions on spares (page 8) and stock TC16; manual says only implement correction workflow if chosen. We chose rejection with explicit limitation for meter replacement/rollover.
- **Accepted changes:** `app/Http/Controllers/InventoryController.php`, `app/Http/Controllers/WorkOrderController.php`, `app/Http/Controllers/AssetController.php`, `tests/Feature/WorkOrderLifecycleTest.php`, `tests/Feature/InventoryTest.php`.
- **Verification / observed:** TC16 (issue 3 when only 2 in stock) leaves stock at 2, no movement/part rows added; valid issue creates `-1` movement linked to work order; meter decrease returns validation error and does not create `asset_meters` row. Tests pass on both databases.
- **Limitation:** Meter replacement/rollover correction requires a future approved correction workflow; decreases are currently rejected.

---

## AI-06 — Deployment, persistence, restore drill, MCP research and demo-secret handling

- **Role/context:** Bounded implementer/deployment verifier; inputs manual pages 13–16, Cloudflare docs MCP, Docker Desktop engine.
- **Suggestion and evidence:** Use PostgreSQL 17 in Compose with named volume and health check; expose app only on loopback `127.0.0.1:8080`; add optional `cloudflared` profile with token from untracked `.env`; serve plain HTTP port 80 in Caddy behind Cloudflare TLS termination with trusted proxy subnet `172.28.0.0/16`; record Cloudflare Tunnel published-route guidance obtained via read-only MCP; create `scripts/postgres-backup.sh`, `scripts/postgres-restore.sh`, `scripts/verify-restore.sh`; move demo passwords out of tracked seeders/tests/docs into untracked `DEMO_*_PASSWORD` env values.
- **Review:** Confirmed Cloudflare MCP tools are read-only docs search and no account was changed. Confirmed restore drill uses custom-format dump and checksum; verified restored sentinel value differs from mutated value and counts return to expected. Confirmed persistence across `docker compose down` / `up -d` without volume deletion. Noticed `.env.production.example` initially had unquoted spaces in `APP_NAME`, corrected quoting before clean use. The first InfinityFree check on this date returned SSL EOF/empty reply from both WSL and Windows curl; this was recorded honestly rather than claiming live success at that time, and later owner browser verification + deployment is recorded below.
- **Verification / observed:**
  - Docker Compose config valid; stack built and started; `/up` and `/login` returned HTTP 200 locally; seed counts match exact dataset.
  - Restore drill: `RESTORE_DRILL=PASS`; sentinel `Main crane monthly inspection` restored; counts `1 vessels, 10 assets, 8 plans, 6 work_orders, 6 inventory, 3 users`.
  - Persistence: marker `TC17-PERSIST-MARKER` existed after full `docker compose down` then `up -d`; `/up` 200.
  - MCP evidence: `docs-ai-search` 0.5.0 returned official Tunnel get-started URL and route guidance (`http://localhost:80` / origin HTTP details), recorded in `docs/ai/MCP_EVIDENCE.md`.
- **Limitation / owner action:** A Cloudflare account with an authorised student-ID hostname and tunnel token, plus an approved always-on origin host, are still required for public HTTPS through Cloudflare. The preserved public URL `https://cmms-s79000.infinityfree.me/login` was later backed up, deployed and browser-verified by the owner (see update below). No secret was committed.

### Update (22 Dec 2026) — owner-approved InfinityFree backup/deploy/reset

- **Access and backup:** Owner chose Option B and supplied InfinityFree FTP credentials privately via an untracked chmod-600 `.env.deploy.local`; never committed or printed. Before any remote change, the full phpMyAdmin export was verified (30 `CREATE TABLE` statements, ~158 KB SQL, old schema with 10 migrations, no Level 4 migration; SHA-256 `1066156ebb4be14fd99d173e4c308a4f8fbb0906cad10d4f2cdd8207fde9b0dc`) and all 253 non-vendor `/htdocs` files plus remote listing were saved in private ignored `backups/infinityfree-2026-12-22/`. Remote `composer.json`/`composer.lock` matched the release, so `vendor/` and server `.env`/root `.htaccess`/`storage/` were preserved.
- **Approved reset/deploy:** Because the old live DB had legacy schema/data (8 users, 20 assets, 5 plans, 10 work orders, 10 items), owner approved a backup-first reset + fresh seed. `npm run build` PASS and SQLite suite 84 passed/500 assertions before upload; 98 changed/new release files uploaded via FTP (plain port 21 because FTPS data channels reset). A temporary token-protected PHP script under remote `public/` ran `migrate:fresh --seed --force`, returned `DEPLOY_DB_OK`, then self-deleted (verified absent via FTP). Temporary `DEMO_*` values were placed only on server `.env` for seeding; original `.env` (1014 bytes) was restored byte-identical and verified. Temporary result file removed; no temporary PHP remained. Local temp helper/token files and `.env.deploy.local` were deleted after completion; backups remain private/untracked.
- **Observed server result:** 1 vessel, 10 assets, 8 maintenance plans (3 calendar, 3 meter, 2 dual), 6 work orders (OPEN 1, IN_PROGRESS 1, SUBMITTED 1, CLOSED 3), 6 inventory items, 3 users, 3 roles (`Chief Engineer`, `Technician`, `Viewer`), statuses `OPEN, IN_PROGRESS, SUBMITTED, CLOSED`; password hash checks passed for all three demo emails; schema checks true for `vessels`, `active_plan_key`, `meter_interval_hours`.
- **Owner browser verification:** `/up` showed “Application up”; `/login` loaded new page and required manual password (no quick-fill); Chief Engineer `admin@aab.test` logged in; dashboard showed Active assets 10, Open work orders 3, PM due 6, Low stock 1, Maintenance cost RM 562.50, PM compliance 67%, Assets under maintenance 0; `/.env` returned 404. Remaining owner actions: live Technician/Viewer/workflow screenshots/recording, credential rotation, optional Cloudflare hostname/tunnel, final submission archive/checksum. Full evidence: `INFINITYFREE.md`, `docs/testing/TEST_RUN_2026-12-22.md` §7, `docs/testing/TEST_REGISTER.md` TC20.
- **Release freeze:** approved working-tree changes synced into clean clone `S79000_CMMS`, committed as `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` (`Complete MNA4003 Level 4 CMMS release`), tagged `v1.0.0-level4`, and pushed to `origin/main` on 22 Dec 2026 after local tests passed (`84 passed / 500 assertions`).
