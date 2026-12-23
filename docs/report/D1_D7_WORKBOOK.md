# Student evidence templates — completed workbook (D1–D7)

**Reference:** FE-MNA4003-S12026-2027 • Semester 1 2026/2027
**Student:** S79000
**Release verified:** base release 22 December 2026; final verification batch 23 December 2026 (Asia/Kuala_Lumpur), synced from base commit `adf34e7` into the clean clone and released initially as `v1.0.0-level4`.
**Final release tag / commit:** `v1.1.1-level4` on `main` (23 December 2026) includes release tag `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` and follow-up hardening `280c283`. The final tag is pushed to `git@github.com:nurulluqman/CMMS_S79000.git` with a clean submission archive/SHA-256 sidecar stored outside the repo.
**Follow-up hardening + MAN rebrand (23 December 2026):** closed-work-order mutation guards (HTTP 409), active-plan deletion guard, accessibility/UI readability polish, clickable links, and display branding changed to **MAN Shipyard CMMS / MV MAN Cendekia** while preserving legacy accounts/identifiers; display-only rebrand migration added. SQLite + PostgreSQL 17 suites each **89 passed / 553 assertions**, `npm run build` PASS. Live InfinityFree MAN rebrand/migration deployed 23 Dec 2026 (73 files; migration DONE 14.37ms; external reader confirms MAN `/up`/`/login`; owner browser email-button/role check pending).

> No passwords, API keys, production tokens or real vessel/crew data are recorded in this workbook. All operational data are synthetic.

---

## Project charter (template)

- **Student name and ID:** S79000.
- **Project and fictional vessel name:** MAN Shipyard CMMS — MV MAN Cendekia (`AAB-TV-01`, synthetic training vessel; legacy identifier kept for live-data compatibility).
- **Selected ship systems and maintenance problem:** Synthetic propulsion, reduction gearboxes, generator sets, bilge/fire pumps, steering hydraulic, sea-water cooling and compressed-air assets with planned calendar, running-hour and dual-trigger maintenance; problem is coordinating due work, evidence-based completion, spare stock, role separation and auditable history.
- **Primary users and problem each user must solve:**
  - Chief Engineer: manage plans/assignments/master data, review submitted work, return with reason, close and advance baselines, review reports/audit.
  - Technician: see assigned/supervised work, record tasks/labour/spares, submit actual completion evidence; cannot close/administer.
  - Viewer: read-only visibility of authorised screens/reports/requests without changing data.
- **Scope and exclusions:** Scope = ten synthetic assets, eight plans (3 calendar, 3 running-hour, 2 dual), lifecycle `Open→In progress→Submitted→Closed`, spares/meters/history/dashboard/reports. Exclusions = hull/class surveys, real manufacturer intervals/data, condition monitoring/predictive maintenance, procurement finance, meter rollover/replacement correction, closed-order reopen, live public Cloudflare hostname (pending owner credentials). ISM/AMSA context only; intervals invented.
- **Chosen framework and reason:** Laravel 12 + Inertia/React + PostgreSQL 17 under Docker Compose. Laravel provides mature auth/validation/ORM/migrations/queues; React/Inertia gives a straightforward server-authorised UI; PostgreSQL/Docker matches the required PostgreSQL/Docker/Cloudflare path and was verified with a separate test database.
- **Chatbot and coding harness with access route:** OpenCode CLI/agent harness; model DeepSeek V4.1 Flash 1214 Free via OpenCode provider; local shell/file tools; Docker Desktop accessed from WSL via Windows `docker.exe`; read-only Cloudflare docs MCP endpoint `https://docs.mcp.cloudflare.com/mcp`. No secrets given to MCP.
- **Approved host and student ID hostname:**
  - Preserved public demo: [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) (InfinityFree; contains student ID `s79000`). Level 4 release was backed up, deployed and browser-verified there on 22 Dec 2026 (`/up`, `/login`, Chief Engineer dashboard, `/.env` 404); not the PostgreSQL/Docker origin path. Plain agent HTTP fetch hit provider JS challenge/TLS filtering.
  - Local verified Docker origin: [http://127.0.0.1:8080/login](http://127.0.0.1:8080/login) (loopback only).
  - Required Cloudflare hostname: placeholder `https://s79000-cmms.<approved-domain>/login`; **owner approval/domain/tunnel token still required**. No hostname was claimed live.
- **Cost ceiling and institutional support:** No paid service purchased; project aims for zero-cost public demo via existing InfinityFree URL; always-on PostgreSQL/Docker origin host requires owner/lecturer-approved infrastructure (costs/quotas to be recorded by owner, including Docker Desktop education licensing [T35] if applicable).
- **Milestone dates and final release reference:** Verification/deliverable batch completed 22 Dec 2026; final MAN rebrand verification 23 Dec 2026; base clean clone `adf34e7`; final tag `v1.1.1-level4` on `main` (includes `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` and `280c283`), pushed to GitHub; clean archive `S79000_MNA4003_MAN_Shipyard_CMMS_v1.1.1-level4.zip` + `.sha256` generated under `/home/luqma/laravel/CMMS_S79000/submission/` (outside repo).
- **Declaration:** Project uses synthetic demonstration data; invented maintenance intervals are identified; implementation and evidence were verified with tests and observed runs; remaining external actions are stated honestly.

---

## Requirement and test record (template fields; full expanded table in `docs/requirements/REQUIREMENTS.md` and `docs/testing/TEST_REGISTER.md`)

| Requirement ID and short name | User role and need | Required behaviour / acceptance boundary | Maritime basis | Design / implementation | Test ID and expected vs observed | Result / evidence path |
|---|---|---|---|---|---|---|
| R01 Synthetic dataset | All roles; need realistic but safe examples | Exactly 1 vessel, 10 assets, 8 plans (3/3/2), 6 work orders, 6 items, 3 roles; synthetic labels | Fictional-vessel teaching data; no real ship | `DatabaseSeeder`, `RolePermissionSeeder` | `Level4AlignmentTest`: expected exact counts/roles; observed exact counts | PASS; `docs/testing/TEST_REGISTER.md`, `test_*.php` |
| R02 Roles / least privilege | Chief/Technician/Viewer need clear separation | Exactly three roles; only Chief holds `work_orders.close`; direct role checks on server | Organisational control context | Spatie permission, middleware/controller authorization | `Level4AlignmentTest`, `AccessControlTest`, lifecycle TC11/TC12 expected 403; observed 403 | PASS; `docs/security/SECURITY.md` |
| R03 Calendar boundary | Chief/Technician need timely calendar due | Baseline date + interval days; equality Due; next day Overdue; timezone KL | Synthetic 30-day inspection; ISM/AMSA context | `MaintenancePlan::dueState/scopeDue`, timezone config | TC01 30 Nov Not due; TC02 1 Dec Due; TC03 2 Dec Overdue; observed same | PASS; `DueEngineTest` SQLite+PostgreSQL |
| R04 Running-hour boundary | Chief/Technician need hour-based service | Threshold = baseline + interval hours; equality Due; one hour over Overdue | Synthetic 250 h service | `MaintenancePlan::dueState` | TC04 1449/1450/1451 expected Not due/Due/Overdue; observed same at threshold 1450 | PASS; `DueEngineTest` |
| R05 Dual OR | Users need either-trigger due plan | Due if calendar OR hours reaches threshold; trigger explained; count once in due scope | Synthetic dual service | `MaintenancePlan::dueState`, dashboard/report scope | TC05 date-only Due at 1400 h; TC06 hours-only Due at 1450 h; both overdue counted once | PASS; `DueEngineTest` |
| R06 Missing baseline | Users cannot accidentally run from zero baseline | Active plan missing applicable baseline rejected with field errors; zero not substituted | Data-integrity requirement | Controller validation + model guard | TC08 expected field error(s), no record; observed validation errors after collecting all applicable fields | PASS; `DueEngineTest`; earlier one-field failure corrected |
| R07 Missing current meter | Users need warning without hiding due calendar work | Missing current meter = Incomplete hours warning; existing calendar Due/Overdue preserved | Robust operations | `MaintenancePlan` warnings/triggers, UI/report | `DueEngineTest` expected Incomplete + preserved Due; observed same | PASS; `DueEngineTest` |
| R08 Lifecycle transitions | Chief/Technician need controlled state flow | Only Open→In progress→Submitted→Closed; return Submitted→In progress only Chief with reason; reject direct Open→Closed; closed records reject direct mutation/deletion; plans with active orders cannot be deleted | Planned maintenance workflow | `WorkOrderController::updateStatus` + `ensureMutable`, `MaintenancePlanController::destroy`, routes, `WorkOrders/Show.tsx` | TC13 return reason required; TC14 Open→Closed rejected; TC15 completion fields required; HF-01 closed mutations 409; HF-02 active-plan delete blocked; observed expected | PASS; `WorkOrderLifecycleTest`, `MaintenancePlanTest` |
| R09 Role/ownership enforcement | Viewer/Technician must not bypass UI | Direct unauthorised requests return 403/error with unchanged DB/baseline; closed records are immutable on server | Security/control | Permission middleware + controller `ensureCanView`/`ensureMutable` checks + scoped queries | TC11 Viewer write 403; TC12 Technician close 403; HF-01b Technician 409/Viewer 403; observed status/title/baseline unchanged | PASS; `WorkOrderLifecycleTest`, `AccessControlTest` |
| R10 Baseline closure/idempotency | Chief needs accurate next due; no accidental drift | Opening/submitting/generating/returning no baseline change; closure uses actual completion date/meter atomically; repeat close no second update | Maintenance record accuracy | Closure DB transaction + row lock + plan update + history/audit | TC10 baseline Oct 1/1200, actual 5 Nov/1500: submit unchanged; close sets 5 Nov/1500, next 5 Dec/1750; repeat close unchanged | PASS; `WorkOrderLifecycleTest` |
| R11 One active order per plan | Chief/Technician avoid duplicate active jobs | At most one Open/In progress/Submitted per plan; duplicate blocked even on concurrent requests | Work control discipline | `lockForUpdate` + app check + unique nullable `active_plan_key` | TC09 generate twice → one active, second error; direct duplicate rejected; observed exactly one active | PASS; `WorkOrderLifecycleTest`, schema migration |
| R12 Stock integrity | Users trust spare balances | Issue creates signed negative movement; insufficient stock rejects whole operation with no partial stock/part/movement; valid issue deducts once | Spare control/audit | `WorkOrderController::addPart`, `InventoryController`, row lock/transaction | TC16 stock 2, issue 3 rejected no changes; issue 1 success stock 1, movement −1 linked; observed same | PASS; `WorkOrderLifecycleTest`, `InventoryTest` |
| R13 Meter decrease safety | Users cannot silently overwrite meter history | Cumulative meter decrease rejected with validation error; no record inserted | Meter history integrity | `AssetController::addMeter` | TC07 expected validation error/no new row; observed same | PASS; `WorkOrderLifecycleTest` |
| R14 Dashboard/report consistency | Chief/Viewer need reconciled counts/exports | Due/status/stock/audit summaries match same due/status scopes; CSV available; dual counted once | Reporting/records | Dashboard/Report controllers + queries | `DashboardTest`, `ReportTest`, due scope count tests expected/observed pass | PASS; tests + clean environment |
| R15 Reproducible deployment | Owner/marker need clean setup | Docker Compose PostgreSQL 17/Redis/app; config valid; migrate/seed; optional Cloudflare profile; README commands tested with vendor-independent `openssl` APP_KEY command | Manual deployment/recovery criteria | `compose.yaml`, `Dockerfile`, `Caddyfile`, `.env.production.example`, README/Cloudflare docs | TC19 expected clean build/seed/login/lifecycle; observed PASS; TC17 persistence marker PASS | PASS local; see TC20 limitation |
| R16 Public demo link | Owner needs existing public link preserved | [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) unchanged; no credentials in tracked files; shared-hosting notes | User constraint / availability | `INFINITYFREE.md`, dual compatibility, env password handling | TC20 owner-browser smoke PASS on 22 Dec 2026 after verified backup/reset/deploy: `/up` Application up, `/login` manual-password page, Chief Engineer dashboard counts (Active assets 10, Open work orders 3, PM due 6, Low stock 1, PM compliance 67%, cost RM 562.50), `/.env` 404. Agent plain HTTP fetch hit InfinityFree JS challenge/TLS EOF. | **PASS for InfinityFree smoke** (URL preserved); Cloudflare hostname and full live per-role browser screenshots/recording remain owner actions | `docs/testing/TEST_RUN_2026-12-22.md` §7, `INFINITYFREE.md`, TC20 |
| R17 AI workflow/provenance | Assessor needs verifiable AI use | `AGENTS.md`, reusable skill, two bounded roles, read-only MCP call evidence, six decision records | Manual AI/provenance requirements | Docs and skill files | Evidence exists and matches actual tool calls; no fabricated MCP/deployment | PASS evidence; human understanding required |
| R18 Usability/documentation | All users can complete tasks | Clear labels/validation/due warnings/lifecycle controls; labels linked via `htmlFor`/`id`, hint/error `aria-describedby`, icon buttons have `aria-label`; user/deployment/security docs | Manual documentation/usability | Inertia/React UI + `USER_GUIDE.md`, README, docs | `npm run build` PASS (release + follow-up); clean HTTP workflow PASS; docs reviewed | PASS; screenshots/recording/mobile-keyboard capture owner-pending |

Common maritime basis: fictional vessel/synthetic intervals are justified by the approved simulated-vessel brief; ISM Code overview [M1] and AMSA planned-maintenance notice [M2] support planned-maintenance/records context only. No real manufacturer/class approval is asserted.

---

## AI decision records — index (six substantive records in `docs/ai/AI_DECISION_RECORDS.md`)

| Record | Tool/model/access (as exposed) | Purpose / requirement | AI proposal accepted/modified/rejected | Validation and observed result | Skill/role boundary |
|---|---|---|---|---|---|
| AI-01 | OpenCode; DeepSeek V4.1 Flash 1214 Free; local files | Align roles/statuses/seeds with Level 4 C1/C3/C6 | Accepted: exact 3 roles, exact lifecycle, fixed seed counts; removed legacy quick-fill/passwords from Login | `Level4AlignmentTest` and role tests pass SQLite+PostgreSQL; counts exact | Read-only audit then bounded implementer; owner scope |
| AI-02 | Same harness; skill-guided | Due engine calendar/hours/dual OR/missing data C3 | Accepted after correction: validation initially returned one baseline error; fixed to collect applicable errors; TC01–TC06 exact values | `DueEngineTest` pass; equality/OR/timezone/missing-meter preserved | Used `.agents/skills/cmms-schedule-review/SKILL.md`; expected-vs-observed reported |
| AI-03 | Same harness; Docker PostgreSQL | Portability/reproducibility C2/C5 | Accepted with test corrections: hard-coded `asset_id=1` and unordered status selection failed on PostgreSQL; resolve asset code/filter OPEN | First PG run 81 pass/2 fail; focused fix; release 84 pass/500; follow-up 88 pass/537 | Bounded implementer/verifier; isolated test DB only |
| AI-04 | Same harness; server/lifecycle review | Lifecycle/server permissions/atomic closure C3/C6 | Accepted: remove legacy approve flow, exact transitions, return reason, closure transaction/lock/idempotency, active-plan uniqueness; request approval creates OPEN; follow-up closed mutations 409 | Test TC09–TC15 + request approval + HF-01/HF-02 pass; clean HTTP workflow PASS | Read-only role audited routes/UI; implementer changed approved files |
| AI-05 | Same harness; inventory/meter review | Stock/meter integrity C2/C3/C6 | Accepted: signed movement, row lock/full rollback on shortage, reject meter decrease | TC07/TC16 + Inventory tests pass; no partial rows/negative stock | Bounded implementer; limitations documented |
| AI-06 | Same harness; Docker/MCP/docs | Deployment/recovery/secrets C4/C5/C6 | Accepted: PostgreSQL 17 Compose, pdo_pgsql, Caddy HTTP origin behind tunnel, read-only MCP docs, backup/restore scripts, demo env passwords; fixed `.env.production.example` quoting and restore script escaping | MCP calls recorded; restore separate empty DB PASS; persistence marker PASS; clean install PASS; live link check failed and recorded honestly | Human owner still required for live hostname/DNS/token and credential rotation |

No prompt transcripts with secrets are included. Exact model version beyond the harness-exposed model/provider name is not exposed by provider; recorded as such rather than guessed. Each decision record now carries the template fields: tool/model/access, purpose, redacted prompt-context summary, AI proposal, accept/modify/reject reason, changes, files/commit/evidence, validation, role boundary and limitations/source checks/cost. Follow-up hardening (23 Dec 2026) is recorded in `AI_DECISION_RECORDS.md` header and `TEST_RUN_2026-12-22.md` §9.

---

## Agent skill and MCP evidence (template)

### Bounded agent role card

- **Role name and development task:** Role A — Read-only auditor/reviewer; Role B — Bounded implementer/verifier.
- **Inputs and expected output:** Role A receives manual/rubric/templates + repository and outputs ranked gaps/expected-vs-observed without edits. Role B receives owner-approved gaps + project rules and outputs scoped edits, tests/docs and observed verification/limitations.
- **Allowed files, tools and actions:** A: read/search/review; no edit/deploy/destructive DB. B: edit relevant app/schema/tests/docs/compose/scripts, run SQLite/PostgreSQL tests, builds, isolated Docker, backup/restore drill, read-only MCP docs; no live deploy, no credential rotation, no commit/push.
- **Actions that require owner review:** new scope/business rule, schema/destructive DB, public host/domain/token, credential use/rotation, Git history rewrite/commit/push, final submission.
- **Observed result and verification:** all code/rule changes verified in suites; PostgreSQL failures/restore parsing error corrected; deployment claims limited to local verified stack; live public host pending. Evidence: `AGENTS.md`, `docs/ai/AI_WORKFLOW.md`, decision records.

### Reusable skill record

- **Skill purpose and supported harness:** Review CMMS maintenance due logic after schedule/plan/meter/closure changes; Markdown skill file compatible with repository-skill harness discovery (`.agents/skills`).
- **Instruction file/procedure location:** `.agents/skills/cmms-schedule-review/SKILL.md`.
- **Inputs, steps and expected result:** Rules/manual + plan/code/tests; check calendar/hours/dual OR, equality/timezone, missing baseline/current meter, baseline movement on generate/start/submit/return/close, run focused tests, report expected vs observed and wait for owner review before scope changes.
- **Actual invocation and evidence:** Used for due-engine/closure work; outputs reflected in `DueEngineTest` exact TC01–TC06 and `WorkOrderLifecycleTest` TC10/closure tests; expected-vs-observed reported; corrections captured in AI-02/03.

### MCP connection record

- **Publisher, official source, endpoint:** Cloudflare official documentation server; `https://docs.mcp.cloudflare.com/mcp`; Streamable HTTP JSON-RPC; server `docs-ai-search` version `0.5.0`; protocol `2025-06-18`; checked 22 Dec 2026 00:20–00:22 UTC (08:20–08:22 MYT).
- **Project scope, permissions and excluded actions:** Docs-only; no auth token/account; available tools `search_cloudflare_documentation` and `migrate_pages_to_workers_guide`, both `readOnlyHint: true`. No DNS/tunnel/account/deploy mutation; no database/app data shared. Only search tool called.
- **Actual tool call, returned information and check:** `search_cloudflare_documentation` query `Cloudflare Tunnel Docker Compose token route hostname to origin HTTP service`; returned official Get Started/Create Remote Tunnel URLs and guidance to create a published-application route mapping hostname to local service URL (HTTP port 80 example `http://localhost:80`, or `http://app:80` in Compose). Cross-checked against `docker/Caddyfile` (`auto_https off`, port 80), `compose.yaml` (`cloudflared` profile, `app:80`, fixed private network), and `.env.production.example` trusted proxies/URL. Raw request/response excerpts: `docs/ai/MCP_EVIDENCE.md`.
- **Revocation/disable method:** Endpoint is optional/stateless public docs; disable by removing the MCP entry from local OpenCode config (example in `docs/ai/AI_WORKFLOW.md`/`MCP_EVIDENCE.md`). No account token to revoke; if a token is later used for a different MCP, revoke it in Cloudflare dashboard/host secret manager.

---

## D1 Hosted system

- **D1 file/URL:** Preserved existing link [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) (URL unchanged; full DB/file backup verified, Level 4 release deployed and synthetic DB reset/seeded with owner approval on 22 Dec 2026; original server `.env` restored; owner browser verified `/up`, `/login`, Chief Engineer dashboard and `/.env` 404). Verified local PostgreSQL/Docker origin [http://127.0.0.1:8080/login](http://127.0.0.1:8080/login); public Cloudflare hostname placeholder pending owner approval/token. See `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`, `INFINITYFREE.md`, `docs/testing/TEST_REGISTER.md` TC20.
- **Rubric link:** C3 C5 C6.
- **Access:** Marking credentials supplied separately through approved private channel; emails `admin@aab.test` (Chief Engineer), `user@aab.test` (Technician), `viewer@aab.test` (Viewer). The login page lists these demo emails as click-to-fill buttons; no passwords are displayed or included in the package.
- **Evidence still owner-captured:** real screenshots from the live/marking host showing URL/hostname, login/role separation and a workflow; not fabricated here.

## D2 Source and release

- **D2 file/URL:** Synced to clean clone `/home/luqma/laravel/CMMS_S79000/S79000_CMMS` (the source working directory `/home/luqma/laravel/CMMS_S79000` has no `.git`); remote `git@github.com:nurulluqman/CMMS_S79000.git`, `main` at final tag `v1.1.1-level4` (23 Dec 2026; includes release `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` and follow-up `280c283`); base commit `adf34e7` preserved in history; clean archive/checksum created outside repo.
- **Rubric link:** C2 C3 C5.
- **Contents:** Laravel app, migrations, seeders, tests, `compose.yaml`, `Dockerfile`, `.env` examples with placeholders, `scripts/*`, `.agents` skill, docs/evidence. Lock files `composer.lock` and `package-lock.json` are included. Archive must exclude `.env`, `database/*.sqlite`, `vendor` (optional if install via Composer), `node_modules`, `public/build` (optional if build via npm), logs, dumps/backups and temp scripts.
- **Hygiene:** run grep/archive inspection before submission; no credentials/tokens; earlier Git history credential exposure requires rotation/cleanup with owner approval (`docs/security/SECURITY.md`). Follow-up `280c283` and final rebrand `v1.1.1-level4` add no `.env`/backup/credential data; archive contains tracked files only.

## D3 Technical report

- **D3 file/URL:** `docs/report/REPORT.md` (with supporting `docs/requirements/REQUIREMENTS.md`, `docs/architecture/DATA_MODEL.md`, `docs/ai/*`).
- **Rubric link:** C1 C2 C4 (and cross-cuts C3/C6).
- **Summary:** purpose/scope; architecture/ER/constraints; worked calendar/hours/dual examples and TC10 closure; AI tools/roles/skill/MCP/six template-field records and failures corrected; versions/tests/limitations; deployment/restore; evaluation/references/demo rehearsal. Updated for final tag `v1.1.1-level4` (23 Dec 2026): MAN display branding + rebrand migration; **89/553** tests on SQLite and PostgreSQL 17.

## D4 User and deployment guides

- **D4 files/URLs:** `README.md` (overview, quick start, tests, roles, limitations); `docs/report/USER_GUIDE.md` (role tasks, demo script, troubleshooting); `docs/deployment/CLOUDFLARE_DEPLOYMENT.md` (Cloudflare/Docker/PostgreSQL); `docs/deployment/RESTORE_EVIDENCE.md`; `DEPLOYMENT.md`; `INFINITYFREE.md`.
- **Rubric link:** C5 C8.
- **Check:** commands tested on clean Docker stack; PostgreSQL test command uses separate DB; seed passwords come from untracked `DEMO_*` env; README/Cloudflare key command now uses `openssl rand` without host `vendor/`; no secret in guides.

## D5 Test and recovery evidence

- **D5 files/URLs:** `docs/testing/TEST_REGISTER.md` (TC01–TC20 expected/observed/result/evidence), `docs/testing/TEST_RUN_2026-12-22.md` (exact runs, defect corrections, outputs), `docs/deployment/RESTORE_EVIDENCE.md`, scripts `scripts/postgres-backup.sh`, `postgres-restore.sh`, `verify-restore.sh`, tests under `tests/Feature`.
- **Rubric link:** C6 C7.
- **Headline observed results:** Release `7d5a71b`: SQLite **84 passed/500 assertions**; PostgreSQL 17 **84 passed/500 assertions**. Follow-up 23 Dec 2026 commit `280c283`: **88 passed/537 assertions** on SQLite and **88 passed/537 assertions** on PostgreSQL 17; `npm run build` PASS (release + follow-up after accessibility labels); persistence marker after `docker compose down`/`up -d` PASS; restore into separate empty database `RESTORE_DRILL=PASS` with Laravel read and HTTP login/dashboard on restored DB; clean Compose install/seed/login/HTTP full lifecycle PASS; read-only docs MCP PASS.
- **Failures corrected:** PostgreSQL hard-coded asset ID/order selection (tests fixed, rerun); dual baseline validation one-error return (controller fixed); restore script namespace escaping (script fixed, rerun).
- **Not fully verified:** TC20 is partially verified — preserved InfinityFree public host live smoke PASS by owner browser (22 Dec 2026); Cloudflare authorised hostname/token pending; full live per-role browser screenshots/recording remain owner actions. Plain agent HTTP fetch hits InfinityFree provider JS challenge/TLS EOF, not an outage.

### Risk, likelihood, impact and mitigation

| Risk | Likelihood | Impact | Mitigation / current status |
|---|---|---|---|
| Existing InfinityFree public link unavailable or blocked to automated tools near marking | Medium (provider JS challenge/TLS EOF observed from agent; browser live on 22 Dec) | High for public demo | Browser-verified live after backup/deploy; preserve URL, private full DB/file backup, rollback dump and last-known-good package; if outage, follow lecturer outage procedure and provide backup/recovery evidence; do not fake live status. |
| Cloudflare public hostname/token not provisioned | High until owner acts | Medium/High for C5/TC20 | Deployment steps/tunnel profile/Caddy/trusted proxy prepared; owner supplies approved host/domain/token and verifies from second device; keep local verified origin and lab evidence. |
| Earlier demo/FTP/MySQL/database credentials exposed in history/chat | High historically | High security | Rotate all exposed credentials now; store in password manager/private env; remove from current tracked files (done for demo passwords) and rewrite public history with owner approval. |
| PostgreSQL-specific bug missed by SQLite only | Medium if only SQLite used | High data integrity | Full suite runs on PostgreSQL 17; raw due scopes/transactions/unique constraint tested; keep PG in CI/marking verification. |
| Backup exists but restore fails | Low now after drill; unknown on new host | Critical data loss | Verified custom-format dump + checksum + separate empty DB restore + app read/login; repeat on production host before marking and store dump off-volume/off-host. |
| Concurrent duplicate order/partial stock | Low due locks+constraint/transaction, residual race risk | High integrity | `lockForUpdate`, unique `active_plan_key`, single transaction; tests cover duplicate rollback/no partial stock; review under real load if expanded. |
| Meter rollover/replacement unsupported | Medium in real use | Medium operational | Documented limitation; current rule rejects decreases; future approved correction workflow with audit if required. |
| Closed work order mutated or active plan deleted | Low after follow-up guards | High for history/baseline integrity | Direct closed mutations return HTTP 409; active-plan deletion returns error and leaves plan; HF-01/HF-02 tests on SQLite + PostgreSQL; no reopen workflow. |
| Docker image/tag drift (`cloudflared:latest`, base images) | Medium | Medium reproducibility | PostgreSQL/Redis/PHP/Node major versions pinned; pin cloudflared digest after approved pull; lock files retained; document tested versions. |

### Deployment recovery fields

- **Release tag, commit SHA and deployed hostname:** base `adf34e7`; initial release tag `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` pushed 22 Dec 2026; final tag `v1.1.1-level4` pushed 23 Dec 2026. Deployed hostname: preserved InfinityFree `cmms-s79000.infinityfree.me` (Level 4 release deployed + owner browser smoke PASS 22 Dec 2026; follow-up files deployed 23 Dec 2026; final MAN rebrand/migration deployed 23 Dec 2026 with external-reader `/up`/`/login` MAN confirmation and owner browser check pending); local verified `127.0.0.1:8080`; Cloudflare authorised hostname pending.
- **Host, framework, Docker and PostgreSQL versions:** Laravel 12.77.0; PHP 8.4.23 host/8.4.29 container; Docker 29.9.2, Compose v5.6.1; `postgres:17-alpine` (17.12); `redis:7-alpine` (7.4.12); Node v22.23.5/npm 10.9.9; FrankenPHP image `dunglas/frankenphp:1-php8.4`.
- **Cloudflare route and origin service:** Named Tunnel published application route (hostname placeholder `s79000-cmms.<approved-domain>`) → `http://app:80` on fixed private subnet `172.28.0.0/16`; `auto_https off` at origin Caddy, Cloudflare edge TLS; `TRUSTED_PROXIES=172.28.0.0/16`, secure cookies, `APP_URL` HTTPS. Not live yet.
- **Clean startup and migration procedure:** `cp .env.production.example .env` → fill private secrets incl. `APP_KEY` (generate with `printf 'APP_KEY=base64:%s\n' "$(openssl rand -base64 32)"` before host `vendor/` exists), DB/Redis/demo passwords → `docker compose config --quiet` → `docker compose up --build -d` (migrate runs automatically) → `docker compose exec -T app php artisan db:seed --force` → `curl -fsS http://127.0.0.1:8080/up`. Verified TC19; key command fixed 23 Dec 2026 after clean-archive test found host `vendor/` was absent.
- **Persistent data location and backup method:** PostgreSQL named volume `postgres_data` (Redis `redis_data`, app `storage_public`); `scripts/postgres-backup.sh /secure/path/outside/volume` creates custom-format dump + SHA-256 off-volume on host; never commit dump.
- **Backup timestamp and restoration target:** Drill timestamp `2026-12-22T00:28:16Z` (backup filename `aab-cmms-postgres-20261222T002816Z.dump`); target separate empty DB `aab_cmms_restore_check` (synthetic local Compose PostgreSQL 17); checksum `4702ef2c109444550155305c4e32004153771b4973143ab559fdb31af4097169` verified OK. Temporary backup removed after drill.
- **Restore steps and comparison evidence:** `scripts/verify-restore.sh` / manual separate-DB restore. Source-before summary and restored summary identical: `1|10|8|6|6|6|3|21|PM-CAL-01:Main crane monthly inspection:2026-11-17:NULL:2026-12-17|WO-DEMO-001:2026-12-22 09:30:2.50:NULL|SP-001:120.00:50.00|259.00`; Laravel read `{"plans":8,"sentinel":"Main crane monthly inspection","closed_work_orders":4}`; one-off restored app HTTP login 302/dashboard 200. Source sentinel mutated then reverted; restored DB retained original name.
- **Restart/outage test and result:** Marker `TC17-PERSIST-MARKER` written; `docker compose down` then `up -d` without deleting volumes; marker and counts (`assets=10, plans=8, work_orders=6`) persisted; `/up` 200. PASS.
- **Fallback access and approved availability end date:** Preserve source/release archive, DB backups, deployment instructions and last-known-good evidence; public fallback URL [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) (live and browser-verified 22 Dec 2026 after verified backup/reset/deploy; owner holds private full pre-reset DB export and file backup). Approved availability end date is to be confirmed by lecturer/owner; no paid hosting purchased.

---

## D6 AI and provenance records

- **D6 files/URLs:** `AGENTS.md`; `.agents/skills/cmms-schedule-review/SKILL.md`; `docs/ai/AI_WORKFLOW.md`; `docs/ai/AI_DECISION_RECORDS.md` (six substantive records with template fields; 23 Dec follow-up note); `docs/ai/MCP_EVIDENCE.md`; bounded role/skill/MCP records above; `tests/TestCase.php` + `config/demo.php` show test/synthetic credential handling.
- **Rubric link:** C4.
- **AI tools declared:** OpenCode harness, DeepSeek V4.1 Flash 1214 Free via OpenCode provider, Docker Desktop engine, Cloudflare docs MCP (read-only, docs only), Python stdlib/openpyxl/pypdf used to inspect issued files/rubric; no undisclosed external code copied. Model provider did not expose a more specific build/version; recorded as not exposed instead of guessing.
- **Provenance statement:** AI-generated suggestions/changes were checked against manual/rubric/templates, tests and observed database/app results. Actual failures and corrections recorded. Evidence files are reproducible locally; live deployment screenshots/recording are owner actions not fabricated.

## D7 Recording and demonstration

- **D7 file/URL:** 15-minute demonstration script/rehearsal plan in `docs/report/REPORT.md` §8 and task workflow in `docs/report/USER_GUIDE.md` §4; a real video/recording and public-host screenshots are **to be captured by the owner/student** before submission (not fabricated).
- **Rubric link:** C9.
- **Session timing:** Minutes 0–6 demonstrate complete workflow + role/due behaviour; minutes 6–12 technical Q&A on design/data/decisions/tests/limitations; minutes 12–15 replay boundary test and explain a genuine earlier correction/tradeoff.
- **Tools/checklist for recording:** use approved hostname (`https://s79000-cmms.<approved-domain>` once live) or clearly labelled local verified origin if lecturer approves contingency; show URL, login as each role (credentials not visible on screen), planned due warning, lifecycle Open→In progress→Submitted→Closed, return reason optional, stock shortage rejection, baseline before/after, test output. Hide bookmarks/password managers/terminals containing secrets. Check audio, browser zoom and second-device access. If public host is down, follow outage procedure and state the observed failure honestly.

---

## Final declaration and evidence manifest

> Complete this declaration after reviewing the submitted release. Any institutional declaration supplied by the coordinator takes precedence.

I confirm that this submission represents my individual work and understanding. I have declared AI tools, external code, data, tutorials and human assistance. I have reviewed the evidence and have not fabricated results. I can explain the main maintenance, database, security and deployment decisions. All operational data used in this assessment are synthetic demonstration data.

- **Student name and ID:** S79000 (owner to sign/date electronically as instructed).
- **Signature or approved electronic declaration and date:** ____________________ (owner/student to complete at submission).
- **Assessment reference and final commit SHA:** FE-MNA4003-S12026-2027; base `adf34e7`; initial release `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb` (22 Dec 2026); follow-up `280c283`; **final tag `v1.1.1-level4`** (23 Dec 2026; SQLite + PostgreSQL each 89 passed/553 assertions). Clean archive `S79000_MNA4003_MAN_Shipyard_CMMS_v1.1.1-level4.zip` and SHA-256 sidecar created under `/home/luqma/laravel/CMMS_S79000/submission/`; owner signs declaration and submits.
- **Note on unverified items:** TC20 partially verified — InfinityFree public host live smoke PASS on 22 Dec 2026 (owner browser; `/up`, `/login`, Chief Engineer dashboard, `/.env` 404); follow-up `280c283` files deployed 23 Dec 2026 and FTP size/hash verified; final MAN display rebrand (`v1.1.1-level4`) and display-only migration **deployed live 23 Dec 2026** (73 files, migration DONE 14.37ms; external reader confirms MAN `/up`/`/login`), with owner browser email-button/role check pending; Cloudflare public hostname/tunnel credential pending owner; live per-role screenshots, recording, declaration signature and credential rotation remain owner actions. These are explicitly declared, not hidden.

| Deliverable | File or URL | Rubric link | Status in this package |
|---|---|---|---|
| D1 Hosted system | [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) (preserved; Level 4 deployed + owner browser smoke PASS 22 Dec 2026; MAN rebrand/migration deployed 23 Dec 2026, external-reader MAN `/up`/`/login` PASS, owner browser check pending); local verified [http://127.0.0.1:8080/login](http://127.0.0.1:8080/login); Cloudflare deployment guide | C3 C5 C6 | InfinityFree live smoke + MAN deployment PASS; Cloudflare public host + owner browser role/email-button check required; demo emails listed, passwords private |
| D2 Source and release | Repository `git@github.com:nurulluqman/CMMS_S79000.git` `main`; final tag `v1.1.1-level4`; initial release `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb`; follow-up `280c283`; base `adf34e7`; clean archive `S79000_MNA4003_MAN_Shipyard_CMMS_v1.1.1-level4.zip` + `.sha256` in `/home/luqma/laravel/CMMS_S79000/submission/` | C2 C3 C5 | Code/migrations/seed/tests/docs committed and pushed; final MAN rebrand passes 89/553 both DBs; no secrets; clean archive/checksum created |
| D3 Technical report | `docs/report/REPORT.md` (+ requirements/model docs) | C1 C2 C4 | Complete draft with honest C1–C9 status and references |
| D4 User and deployment guides | `README.md`, `docs/report/USER_GUIDE.md`, `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`, `docs/deployment/RESTORE_EVIDENCE.md`, `DEPLOYMENT.md`, `INFINITYFREE.md` | C5 C8 | Complete, tested instructions; owner to add final host details/screenshots if required |
| D5 Test and recovery evidence | `docs/testing/TEST_REGISTER.md`, `docs/testing/TEST_RUN_2026-12-22.md`, `docs/deployment/RESTORE_EVIDENCE.md`, `scripts/*`, `tests/*` | C6 C7 | Final `v1.1.1-level4`: 89/553 tests on SQLite and PostgreSQL 17 (release 84/500, follow-up 88/537); restore PASS; TC20 partially verified (InfinityFree live smoke + MAN rebrand deployment PASS; Cloudflare hostname and owner browser role/recording pending) |
| D6 AI and provenance records | `AGENTS.md`, `.agents/skills/cmms-schedule-review/SKILL.md`, `docs/ai/AI_WORKFLOW.md`, `AI_DECISION_RECORDS.md`, `MCP_EVIDENCE.md` | C4 | Bounded roles/skill/MCP recorded; six decision records with template fields + follow-up/rebrand notes; failures corrected |
| D7 Recording and demonstration | Script in `REPORT.md` §8 / `USER_GUIDE.md`; actual recording/screenshots owner-captured | C9 | Prepared, not fabricated; student rehearsal required |

### Final review checklist

- [x] Repository/package release references are consistent (base `adf34e7`; `v1.0.0-level4` = `7d5a71bb98d168567837087c5a47fa92c5a3f3fb`; final tag `v1.1.1-level4`; clean archive/checksum generated).
- [x] Follow-up hardening `280c283` and final MAN display rebrand `v1.1.1-level4` committed/pushed on `main` (88/537 follow-up; final 89/553 on SQLite + PostgreSQL).
- [ ] Private assessor access works and is supplied through approved channel (owner to verify final host and deliver credentials privately; do not put them in archive).
- [x] No passwords/API keys/production tokens in current tracked docs/code outside history caveat; demo passwords supplied via untracked env; verify archive before sending.
- [x] Test register distinguishes expected vs observed results and includes honest failures/limitations.
- [ ] Final public hostname screenshots/recording from second device captured after owner finishes InfinityFree role/email-button and Cloudflare checks (TC20 InfinityFree smoke + MAN rebrand/migration deploy PASS; owner capture pending).
- [x] Restore verified into separate empty DB; persistence verified; backup dump untracked.
- [ ] Submission receipt and approved arrangements retained by student; MAN live deployment complete, archive/checksum ready, but owner must rotate shared FTP/vPanel password, record video, sign declaration and submit.
