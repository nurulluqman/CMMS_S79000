# MAN Shipyard CMMS — technical report

**Student:** S79000  
**Course:** MNA4003 Individual Final Project, Semester 1 2026/2027  
**Fictional vessel:** MV MAN Cendekia
**Release base / tags:** base `adf34e7`; initial release tag `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` (22 December 2026, `git@github.com:nurulluqman/CMMS_S79000.git` `main`); final verified tag `v1.1.1-level4` (23 December 2026) adds follow-up hardening (`280c283`), UI/accessibility/readability polish, demo-email selector, clickable links and MAN display branding (`MAN Shipyard CMMS`, `MV MAN Cendekia`; legacy accounts/IDs unchanged). Final verification: SQLite and PostgreSQL 17 each **89 passed / 553 assertions**, `npm run build` PASS. Final MAN rebrand/migration was deployed to InfinityFree on 23 Dec 2026 (73 files; display-only migration DONE; external-reader `/up` and `/login` confirm MAN branding; owner browser email-button/role check pending).

> All operational data are synthetic demonstration data. Maintenance intervals and equipment descriptions are invented for teaching and do not represent a real vessel, manufacturer instruction, UMT vessel or class approval. No passwords or tokens are included in this report.

**Live demo:** [MAN Shipyard CMMS — sign in](https://cmms-s79000.infinityfree.me/login)

**Synthetic demo accounts:** `admin@aab.test` (Chief Engineer), `user@aab.test` (Technician), `viewer@aab.test` (Viewer). Passwords are supplied privately through the approved submission channel; the login page lists the demo emails only and never displays passwords. Display branding is MAN Shipyard CMMS / MV MAN Cendekia; legacy `@aab.test` emails and AAB identifier codes are retained internally for compatibility.

## 1. Purpose and scope

The project delivers a small but complete Ship CMMS for a fictional vessel, **MV MAN Cendekia**, with ten synthetic assets, eight maintenance plans, six seeded work orders and six spare items. It addresses the problem of coordinating planned maintenance, evidence-based work completion, spare usage and audit visibility across three different users without exposing administrative functions to read-only or field roles.

- **Chief Engineer:** owns plans, master data, assignments, review/return, closure, reports and audit; only this role may close a work order.
- **Technician:** performs assigned work, records tasks/labour/spares and submits actual completion evidence; cannot close or administer.
- **Viewer:** reads authorised records and reports only.

**Maintenance boundary:** machinery/auxiliary planned maintenance (propulsion, gearboxes, generator sets, pumps, steering, cooling, compressed air), work-order execution, spare stock movements, meter readings and audit/history. **Exclusions:** hull/class surveys, real manufacturer intervals, real vessel/crew data, condition monitoring/predictive maintenance, procurement finance, meter rollover/replacement correction and a live Cloudflare hostname pending owner credentials. Detailed vessel/scope/requirements traceability is in `docs/requirements/REQUIREMENTS.md`.

Key references for maritime context are the IMO ISM Code maintenance context [M1] and AMSA planned-maintenance notice [M2]; these motivate the planned-maintenance/evidence boundary only, not the invented intervals.

## 2. Design

### 2.1 Application architecture

Laravel 12 serves Inertia/React pages and server-side controllers. Eloquent models enforce relationships/business rules; middleware plus controller authorization enforce roles; PostgreSQL 17 is the primary production-equivalent database under Docker Compose. Redis provides cache/queue/session support in the Compose stack. A multi-stage Docker build builds Vite assets with Node 22 and runs FrankenPHP/Caddy on internal port 80. Cloudflare Tunnel (optional Compose profile) is the intended public ingress; local ports are loopback-only.

```text
React/Inertia pages (built assets)
        │ HTTPS (Cloudflare edge when public)
        ▼
Laravel routes/controllers ── Spatie permissions/ownership checks
        │
        ├── MaintenancePlan due engine (calendar / hours / dual OR)
        ├── WorkOrderController transaction lifecycle + closure
        ├── InventoryController / AssetController stock + meter integrity
        └── Eloquent models ── PostgreSQL 17 (persistent volume)
                              Redis 7 (runtime services)
```

Database entity diagram, constraints and transaction detail: `docs/architecture/DATA_MODEL.md`. The committed migrations are the schema source; the Level 4 additions are in `database/migrations/2026_12_22_000001_add_level4_schema.php`.

### 2.2 Data integrity and roles

- Seed cardinality is fixed: **1 vessel, 10 assets, 8 plans (3 calendar, 3 running-hour, 2 dual), 6 work orders across all four states, 6 inventory items, 3 users/roles**.
- Constraints include unique codes/numbers, required relationships, positive plan intervals, non-negative stock/actual values and a unique nullable `active_plan_key` preventing more than one active order per plan. Application locks/checks complement the database constraint.
- Plan baselines are nullable and owned by closure; zero is never substituted for missing baseline data. Missing current meter produces an **Incomplete** warning without erasing a known due/overdue calendar trigger.
- Work-order closure runs in a transaction with row locking, checks server permissions and current state, advances baselines from **actual completion date and actual meter/hours**, records history/audit, and is idempotent on repeated closure.
- Stock issue locks the inventory item, checks full quantity, creates a signed negative movement and work-order part atomically; failure rolls back all changes.
- Cumulative meter readings cannot silently decrease; they are rejected with a validation error.

## 3. Maintenance behaviour and worked rules

### 3.1 Due-engine examples (Asia/Kuala_Lumpur)

| Case | Input | Expected | Observed test |
|---|---|---|---|
| TC01 | Calendar baseline 1 Nov 2026, interval 30 days, observe 30 Nov 2026 | Not due | Not due; next due 1 Dec 2026 |
| TC02 | Same plan, observe 1 Dec 2026 | Due at equality | Due |
| TC03 | Same plan, observe 2 Dec 2026 | Overdue | Overdue |
| TC04 | Running-hour baseline 1200 h, interval 250 h, threshold 1450; readings 1449/1450/1451 | Not due / Due / Overdue | Same |
| TC05 | Dual plan baseline 1 Nov/1200 h +30 days/250 h; on 1 Dec at 1400 h | Due via date trigger | Due; calendar trigger due, hours not due |
| TC06 | Same dual plan on 20 Nov at 1450 h | Due via hours trigger | Due; hours due, date not due; counted once when both overdue |
| Missing data | Active plan missing applicable baseline | Rejected on create/activate | Field validation errors; no zero substitution |
| Missing current meter | Calendar part due, hours reading unavailable | Preserve calendar Due/Overdue; hours Incomplete | Warning shown; due state preserved |

Automated evidence: `DueEngineTest` (TC01–TC06 aligned exactly to manual values; dual overdue/scope/missing-meter/baseline tests) on SQLite and PostgreSQL 17.

### 3.2 Work-order lifecycle and TC10 closure example

Only transitions `Open → In progress → Submitted → Closed` are accepted. `Submitted → In progress` (return) is allowed only for Chief Engineer and requires a reason; direct `Open → Closed` or submitting without actual completion fields is rejected. Maintenance-request approval creates an **Open** work order, not a legacy approved state.

TC10 dual closure example: plan baseline 1 Oct 2026 / 1200 h, intervals 30 days / 250 h; work order actual completion 5 Nov 2026 / 1500 h. Submission leaves the baseline unchanged. Chief Engineer closure advances baseline to 5 Nov / 1500 h, so next calendar threshold is 5 Dec 2026 and next hours threshold is 1750 h. Repeating the closure request returns a success/idempotent response and does not move the baseline again. Observed in `WorkOrderLifecycleTest::test_tc10_dual_plan_closure_uses_actual_completion_date_and_meter_and_repeat_close_is_idempotent`.

A return preserves the earlier submission and reason in history. The clean Docker HTTP run also confirmed actual completion cannot precede actual start: submitting with an earlier time was rejected, and resubmitting with a later valid time succeeded.

### 3.3 Spares and meter handling

Issuing three units when only two are available is rejected with no mutation of stock, movements or parts. A valid issue creates a negative signed movement and deducts once. A cumulative meter decrease is rejected. Observed in `WorkOrderLifecycleTest` and `InventoryTest`.

## 4. AI assistance and provenance

- **Harness/model/access:** OpenCode CLI/agent environment with DeepSeek V4.1 Flash 1214 Free via OpenCode provider; shell/file tools for repository work; Docker Desktop engine for containers. The exact provider model ID/variant was supplied by the harness, not inferred from an external leaderboard.
- **Two bounded roles:** a read-only auditor/reviewer that inspects requirements/code/tests and reports gaps without editing; and a bounded implementer/verifier that edits only owner-approved scope and runs non-destructive local checks. The owner gates scope, credentials, live deployment and final review. Details: `docs/ai/AI_WORKFLOW.md`.
- **Reusable skill:** `.agents/skills/cmms-schedule-review/SKILL.md` guides due-engine changes through calendar/hours/dual-OR checks, equality/timezone, missing data, baseline movement and focused tests. Used for the due/closure review.
- **MCP evidence:** read-only official Cloudflare documentation endpoint `https://docs.mcp.cloudflare.com/mcp`, server `docs-ai-search 0.5.0`, tools `search_cloudflare_documentation` and `migrate_pages_to_workers_guide` (both read-only hints). Actual initialize/tools-list/search calls and returned Tunnel guidance (`http://app:80` / origin HTTP service) are recorded in `docs/ai/MCP_EVIDENCE.md`; no account change or secret was involved. No MCP browser/automation or write tool was used.
- **Six substantive AI decision records:** `docs/ai/AI_DECISION_RECORDS.md` — roles/lifecycle alignment (AI-01), due engine/missing baseline correction (AI-02), PostgreSQL portability corrections (AI-03), server lifecycle/atomic closure (AI-04), stock/meter integrity (AI-05), deployment/restore/MCP/secret handling (AI-06).

**Failures/corrections showing verification rather than blind acceptance:**

1. Due-engine missing-baseline validation initially returned only one field error; controller validation was corrected to collect all applicable errors.
2. First PostgreSQL full run found two test defects from hard-coded `asset_id=1` and unordered selection; tests were fixed and rerun. A later focused run found a non-Open order selection under PostgreSQL ordering; corrected to filter status `OPEN`.
3. First separate-restore script attempt failed due over-escaped namespace in inline tinker code; source sentinel was reverted, script quoting fixed, rerun passed.

## 5. Implementation and verification

**Versions:** Laravel 12.77.0; PHP 8.4.23 host / 8.4.29 app container; Node 22.23.5 / npm 10.9.9; PostgreSQL 17.12 (`postgres:17-alpine`); Redis 7.4.12; Docker 29.9.2; Compose v5.6.1. Composer/npm lock files record dependencies.

**Automated tests:**

| Suite | Result |
|---|---|
| SQLite in-memory full feature suite | **89 passed (553 assertions)** final tag `v1.1.1-level4` (23 Dec 2026); previous follow-up `280c283`: 88/537; release `7d5a71b`: 84/500 |
| PostgreSQL 17 separate test database full suite | **89 passed (553 assertions)** final tag `v1.1.1-level4` (23 Dec 2026); previous follow-up `280c283`: 88/537; release `7d5a71b`: 84/500 |
| Frontend `npm run build` (`tsc && vite build`) | PASS (final MAN rebrand 23 Dec 2026, `✓ built in 6.80s`; follow-up 23 Dec 2026 `✓ built in 6.92s`; release `7d5a71b` PASS) |

Manual TC01–TC20 mapping plus follow-up HF-01a/HF-01b/HF-02 checks with expected vs observed and pass/fail status: `docs/testing/TEST_REGISTER.md`. Full run log including defects/corrections and raw key outputs: `docs/testing/TEST_RUN_2026-12-22.md` (§§1–8 release; §9–§10 follow-up/deploy; §11 MAN rebrand final).

**Implemented areas:** role/seed alignment; calendar/meter/dual plan form and UI warnings; due scopes/dashboard/report consistency; server-enforced lifecycle UI/API; transactional closure/baseline/idempotency; duplicate-active prevention; maintenance-request Open creation/history; stock transaction/signed movement; meter-decrease rejection; CSV reports/exports; docs/evidence; Docker/PostgreSQL/Cloudflare config; backup/restore scripts. Follow-up hardening: direct mutating endpoints on `CLOSED` work orders return HTTP 409 (update, tasks, labour, parts, attachments, delete); plans with active `OPEN`/`IN_PROGRESS`/`SUBMITTED` work orders cannot be soft-deleted; clean-checkout key generation uses `openssl` without host `vendor/`; accessible form labels and icon-button labels added.

**Known limitations:**

- No live Cloudflare student hostname was provisioned; public publication of the optional PostgreSQL/Docker/Cloudflare origin path requires owner account/hostname/tunnel credentials. TC20 is therefore **only partially verified** (preserved InfinityFree host passes live smoke checks; Cloudflare hostname pending).
- The existing public InfinityFree link was preserved unchanged; the Level 4 release was deployed there on 22 Dec 2026 after verified backup and owner-approved reset/seed, and browser smoke-checked (`/up`, `/login`, Chief Engineer dashboard, `/.env` 404). Plain agent HTTP fetches hit InfinityFree's JavaScript challenge/TLS filtering, not a site outage. Owner must still rotate previously exposed credentials and capture live role screenshots/recording.
- Meter rollover/replacement correction workflow is not implemented; decreases are rejected.
- Closed orders are retained immutable history: direct mutating endpoints and deletion return HTTP 409; no approved reopen/correction workflow exists. Plans with an active work order cannot be deleted.
- Month/year intervals use Carbon date arithmetic; manual fixed examples use integer days. End-of-month rules are not a manufacturer standard.
- Earlier Git history may still contain removed demo credentials; rotate and clean history with owner approval before public sharing.

## 6. Deployment and recovery

**Verified local Docker/PostgreSQL origin:** `docker compose config --quiet`, `up --build -d`, automatic migration, seed exact counts, `/up` 200 and `/login` 200 on [http://127.0.0.1:8080/login](http://127.0.0.1:8080/login); clean install from removed volumes succeeded with full HTTP work-order workflow Open→In progress→Submitted→Closed and plan baseline advancing to actual completion date. **Persistence:** marker survived full `docker compose down` / `up -d` without `-v` (TC17).

**Verified restore:** `scripts/verify-restore.sh` created a custom-format dump, mutated the source sentinel, restored into separate empty database `aab_cmms_restore_check`, matched counts/selected plan/work-order/stock summary, confirmed Laravel reads restored records, reverted source and printed `RESTORE_DRILL=PASS`. A one-off app container on the restored DB returned HTTP 200 `/login` and `/up`, logged in via HTTP/CSRF (302→dashboard 200). Detail: `docs/deployment/RESTORE_EVIDENCE.md`.

**Preserved InfinityFree public demo (deployed 22 Dec 2026):** owner supplied FTP access; full database export (30 tables, ~158 KB SQL) and 253 non-vendor remote files (including `.env`, root `.htaccess`, uploaded storage) were backed up privately first. The rebuilt release (98 changed/new files including Vite `public/build/` assets) was uploaded without overwriting `.env`/`.htaccess`/`vendor`/`storage`; an owner-approved token-protected temporary script reset/seeded the synthetic MySQL database to exact Level 4 counts (1 vessel, 10 assets, 8 plans 3/3/2, 6 work orders across all four states, 6 inventory items, 3 users/roles), then self-deleted; original server `.env` was restored byte-for-byte. Owner browser checks passed: `/up` “Application up”, `/login` manual-password page, Chief Engineer login/dashboard (Active assets 10, Open work orders 3, PM due 6, Low stock 1, PM compliance 67%, Maintenance cost RM 562.50), `/.env` 404. See `INFINITYFREE.md` and test run §7.

**Cloudflare path:** `compose.yaml` has an optional `cloudflared` service profile with token from untracked `.env`; `docker/Caddyfile` serves plain HTTP :80 with `auto_https off` behind Cloudflare TLS; `TRUSTED_PROXIES=172.28.0.0/16` matches the fixed private network; read-only MCP confirmed official published-route/service-URL guidance. Full steps/checklist: `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`. **Outstanding external action:** owner must supply approved host, authorised hostname containing `S79000`, domain/DNS and tunnel token, deploy and verify from a second network/device. No paid service was purchased for this repository.

## 7. Evaluation against rubric C1–C9

| Criterion | Evidence in release | Status / honest limitation |
|---|---|---|
| C1 Requirements & maritime relevance | Fictional MV MAN Cendekia; ten synthetic assets; stakeholder roles; scope/exclusions and assumptions justified; ISM/AMSA context; traceability in `REQUIREMENTS.md` | Strong evidence; intervals explicitly synthetic, no real vessel/approval. |
| C2 Database design & integrity | ER diagram/migrations; uniqueness/FKs/checks; active-plan unique key; transactions/locking; closure baseline ownership; audit/stock ledger; PostgreSQL tests | Verified SQLite + PostgreSQL; rollover/correction workflow excluded/documented. |
| C3 Core maintenance functions | Calendar/hours/dual OR due engine; missing-data handling; exact lifecycle; return reason; closure actuals/idempotency; closed-record 409 guard; stock/meter rules; request approval creates Open; dashboard/reports/UI | Automated + clean HTTP lifecycle verified; no reopen of closed orders. |
| C4 AI workflow & judgment | `AGENTS.md`; reusable skill; two bounded roles; read-only MCP call evidence; six substantive decision records with template fields; real failures corrected; limitations | Genuine evidence; decisions rely on human review gate; InfinityFree live deployment completed; Cloudflare hostname/tunnel remains pending. |
| C5 Deployment & reproducibility | Docker Compose PostgreSQL 17/Redis/app/tunnel profile; multi-stage Dockerfile; clean setup; exact seed; persistence; restore scripts/evidence; deployment guide; preserved public link; vendor-independent key command | Local Docker/PostgreSQL/restore **verified**; preserved **InfinityFree public demo backed up, deployed and verified** (Level 4 22 Dec 2026; follow-up and MAN rebrand/migration 23 Dec 2026; external reader confirms MAN `/up` and `/login`; owner browser role check pending); **public Cloudflare hostname not live** — Cloudflare hosting/DNS/token remains owner action for full TC20. |
| C6 Security & robustness | Server role/ownership checks; Viewer read-only/Technician cannot close direct tests; closed-order immutability and active-plan delete guards; CSRF/hashing/validation; atomic transactions; least-privilege Compose; demo passwords moved to untracked env; rotation/redaction instructions | Code/secrets-in-current-tree improved; earlier history/leaked credentials still need owner rotation/history cleanup; no MFA. |
| C7 Testing & verification evidence | Final tag `v1.1.1-level4`: 89 tests/553 assertions on SQLite + PostgreSQL; TC01–TC20 register expected vs observed; HF checks and rebrand migration test; defect corrections recorded; restore/persistence/clean HTTP evidence; live InfinityFree deployment result | TC01–TC19 + HF/rebrand checks pass in reported environment; **TC20 partially verified** (InfinityFree live smoke PASS; MAN rebrand + display migration live with external-renderer MAN confirmation; owner browser per-role/email-button checks and Cloudflare hostname pending); screenshots/recording still owner-captured. |
| C8 Usability & documentation | README, `USER_GUIDE.md`, deployment/restore/security/requirements/model docs; responsive Inertia/React labels/validation now linked via `htmlFor`/`id` with hint/error `aria-describedby`; icon-only mobile/toast/modal controls have `aria-label`; clear due warnings/empty-state errors | Docs comprehensive and corrections applied (clean-checkout command, data-model checks, field naming); actual screenshot/recording package, mobile/keyboard capture and owner final review to add at submission. |
| C9 Individual demonstration & explanation | Prepared 15-min script below; TC10/boundary repro; documented earlier corrections; user guide flow | Requires student to rehearse and explain personally; no recording fabricated. |

## 8. Demonstration and explanation rehearsal (15 minutes)

**Minutes 0–6 — complete maintenance workflow:** Show Chief dashboard/plans due states and one due example (calendar equality or dual OR). Open an Open order, start it, switch to Technician (assigned job), complete task/labour/spare issue including one insufficient-stock failure, enter actual completion fields and submit. Show Viewer read-only or direct denied action. Switch to Chief, close and show plan baseline advanced to actual completion; optionally show a return with reason first.

**Minutes 6–12 — technical questions:** Be ready to explain: due SQL/model rules and KL timezone; nullable baseline/missing meter; why dual is OR and counted once; lifecycle permission matrix and server checks; closure transaction/lock/idempotency; `active_plan_key`; signed stock movement/rollback; meter decrease rejection; migration/ER constraints; what happens if PostgreSQL restarts; what restore tested and what remains external; security/secrets and the known limitations.

**Minutes 12–15 — replay a boundary test and correction:** Run or show expected vs observed for TC02/TC03 or TC04/TC06, and explain a genuine earlier correction, e.g. PostgreSQL test failures from hard-coded `asset_id=1`/unordered status selection, or the dual baseline validation returning only the first missing field. Explain why expected/observed mattered and how re-running affected tests confirmed the fix. Close with remaining limitations honestly (Cloudflare hostname/token still external, live per-role screenshots/recording and credential rotation owner actions, meter rollover, no closed reopen).

## 9. References

- [M1] International Maritime Organization, ISM Code overview — https://www.imo.org/en/OurWork/Safety/Pages/ISMCode.aspx (context for planned-maintenance and records discipline; no equipment intervals taken from it).
- [M2] Australian Maritime Safety Authority, Planned maintenance notice — https://www.amsa.gov.au/news-community/news-and-media-releases/planned-maintenance (context for planned maintenance on vessels; no real vessel data or intervals taken from it).
- [T3] Laravel 12 documentation — https://laravel.com/docs/12.x ; Spatie Laravel Permission documentation — https://spatie.be/docs/laravel-permission/v6/introduction (implementation references).
- [T8] OpenCode documentation — https://opencode.ai/docs/ (harness, rules, skills/config reference).
- [T10] Docker Compose documentation — https://docs.docker.com/compose/ (services, profiles, volumes, health).
- [T11] Docker build secrets/context — https://docs.docker.com/build/building/secrets/ and `.dockerignore` behaviour.
- [T12] PostgreSQL `pg_dump` — https://www.postgresql.org/docs/17/app-pgdump.html ; [T13] `pg_restore` — https://www.postgresql.org/docs/17/app-pgrestore.html ; PostgreSQL 17 — https://www.postgresql.org/docs/17/.
- [T14] Cloudflare Tunnel — https://developers.cloudflare.com/tunnel/get-started/ and https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/ (retrieved via read-only MCP).
- [T23] OpenAI Codex AGENTS.md guidance; [T24] Codex repository skills; [T25] Claude Code skills documentation; [T27] MCP specification/OpenCode MCP docs; [T28] Cloudflare docs MCP server (`https://docs.mcp.cloudflare.com/mcp`).
- [T35] Docker Desktop licensing/education — verify terms for the selected host before commercial/public deployment.
- Issued course documents: `FE-MNA4003-S12026-2027_Student_Manual.pdf`, `FE-MNA4003-S12026-2027_Student_Templates.docx`, `FE-MNA4003-S12026-2027_Rubric.xlsx`.

## Appendix — selected file map

| Path | Purpose |
|---|---|
| `app/Models/MaintenancePlan.php` | Due-state/scope/warning logic |
| `app/Http/Controllers/WorkOrderController.php` | Lifecycle, closure transaction, baselines, stock issue |
| `app/Http/Controllers/InventoryController.php`, `AssetController.php` | Stock ledger and meter validation |
| `database/migrations/2026_12_22_000001_add_level4_schema.php` | Level 4 schema/constraints |
| `database/seeders/DatabaseSeeder.php`, `config/demo.php` | Synthetic seed + untracked demo password env |
| `resources/js/Pages/WorkOrders/Show.tsx`, `MaintenancePlans/*`, `Components/forms/MaintenancePlanForm.tsx` | Lifecycle/due/baseline UI |
| `compose.yaml`, `Dockerfile`, `docker/Caddyfile`, `.env.production.example` | Reproducible PostgreSQL/Docker/Cloudflare path |
| `scripts/postgres-backup.sh`, `postgres-restore.sh`, `verify-restore.sh` | Backup/verified separate-DB restore |
| `tests/Feature/DueEngineTest.php`, `WorkOrderLifecycleTest.php`, `Level4AlignmentTest.php`, `InventoryTest.php` | Critical rule tests |
| `AGENTS.md`, `.agents/skills/cmms-schedule-review/SKILL.md`, `docs/ai/*` | AI workflow/skill/MCP/decision records |
| `docs/testing/TEST_REGISTER.md`, `TEST_RUN_2026-12-22.md` | TC01–TC20 expected vs observed and run log |
| `docs/report/USER_GUIDE.md`, `docs/report/D1_D7_WORKBOOK.md` | User guide and template deliverables |
