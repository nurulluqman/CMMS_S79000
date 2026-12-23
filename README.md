# MAN Shipyard CMMS — MNA4003 Individual Final Project

**Student:** S79000  
**Fictional vessel:** MV MAN Cendekia (`AAB-TV-01`)
**Application:** MAN Shipyard CMMS — an AI-assisted Ship Computerized Maintenance Management System built with Laravel 12, Inertia/React, PostgreSQL 17 and Docker.

> **Display branding (23 December 2026):** the UI, report and docs use **MAN Shipyard CMMS** and the fictional vessel **MV MAN Cendekia**. Legacy internal identifiers remain unchanged for live-data compatibility: synthetic demo emails `*@aab.test`, vessel code `AAB-TV-01`, yard code `AAB`, employee numbers `AAB-000x`, asset serials `SN-AAB-xxx`, and database/container names `aab_cmms`/`aab-cmms`.

> All vessel, asset, meter, work-order, spare and user records are **synthetic teaching data**. Nothing represents a real vessel, UMT vessel, manufacturer approval, real serial number or classification-society maintenance instruction.

## Live and local addresses

**Open live demo directly:** [MAN Shipyard CMMS — sign in](https://cmms-s79000.infinityfree.me/login)

| Purpose | URL | Technology | Status |
|---|---|---|---|
| Preserved public demo link | [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) | InfinityFree shared hosting + MySQL/MariaDB | URL preserved unchanged; **Level 4 release deployed and browser-verified 22 Dec 2026** (`/up`, `/login`, Chief Engineer dashboard, `/.env` 404). **Follow-up commit `280c283` files deployed 23 Dec 2026** (89 files size/hash verified via FTP; owner browser check of the latest login panel pending). **Final tag `v1.1.0-level4` adds MAN display branding; live redeploy/migration is pending current FTP credentials, so the existing live page still shows prior AAB branding.** See `INFINITYFREE.md` and test run §7/§10–§11. |
| Local Docker/PostgreSQL origin | [http://127.0.0.1:8080/login](http://127.0.0.1:8080/login) | Docker Compose: FrankenPHP/Caddy + PostgreSQL 17 + Redis 7 | Verified in clean setup on 22 Dec 2026. |
| Required public origin path | `https://s79000-cmms.<authorised-domain>/login` (placeholder) | Cloudflare Tunnel (`--profile tunnel`) → `http://app:80` | Configuration/documentation prepared; **not live** until owner supplies approved host, authorised student hostname and tunnel token. See `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`. |

## What the application does

- **Fictional vessel and assets:** one vessel, ten assets across propulsion, transmission, power generation, bilge/fire pumps, steering, cooling and compressed air, with synthetic criticality/service status and running-hour readings where applicable.
- **Maintenance plans:** eight seeded plans — **3 calendar, 3 running-hour, 2 dual-trigger** — with positive intervals, source labels and required completion baselines.
- **Due engine (Asia/Kuala_Lumpur):**
  - Calendar: `due date = last completion date + interval days`; due when today reaches the due date.
  - Running-hour: `threshold = last meter baseline + interval hours`; due when current meter reaches threshold.
  - Dual: due when **calendar OR hours** reaches threshold (never require both); equality is **Due**, beyond it **Overdue**; the trigger is explained.
  - Missing applicable baseline blocks active plan creation; never substitutes zero.
  - Missing current meter shows an **Incomplete** hours warning while preserving an already due/overdue calendar status.
  - Unexplained cumulative meter decrease is rejected with a validation error.
- **Work orders:** exact lifecycle **Open → In progress → Submitted → Closed** (`OPEN`, `IN_PROGRESS`, `SUBMITTED`, `CLOSED`), task checklists, labour, parts, attachments, status history/audit and actual completion fields.
  - Technician/authorised Chief can start and submit assigned work; Chief Engineer can return a submitted order with a required reason and close after review.
  - Only closure advances plan baseline from **actual completion date and actual meter/hours**, in one transaction; repeated close is idempotent.
  - At most one active order per plan, backed by row locking and unique `active_plan_key`.
- **Spare stock:** six synthetic items including one low-stock; signed stock movements (`issue` negative, `receipt`/`return` positive); issuing to a work order is atomic and rejects insufficient stock without partial writes.
- **Roles exactly:** **Chief Engineer**, **Technician**, **Viewer**; server-side permission and ownership checks on every request; Viewer read-only.
- **Dashboard/reports/exports:** due, overdue, incomplete and lifecycle counts aligned to the same rules; CSV exports; audit log; master data/settings; synthetic data labels.
- **AI workflow evidence:** project guidance (`AGENTS.md`), reusable skill, two bounded AI roles, read-only Cloudflare docs MCP evidence and six substantive decision records under `docs/ai/`.

## Demo accounts (synthetic)

| Email | Role | Landing page |
|---|---|---|
| `admin@aab.test` | Chief Engineer | Dashboard |
| `user@aab.test` | Technician | Work orders (assigned/supervised) |
| `viewer@aab.test` | Viewer | Dashboard (read-only) |

**Passwords are supplied privately through the approved submission channel, not in this repository.** The login page lists these demo emails as click-to-fill buttons, but never displays passwords. `DatabaseSeeder` reads `DEMO_CHIEF_PASSWORD`, `DEMO_TECHNICIAN_PASSWORD` and `DEMO_VIEWER_PASSWORD` from the untracked `.env` (via `config/demo.php`) and refuses to seed if they are missing. `.env.example` / `.env.production.example` contain placeholders only. On 22 Dec 2026 the owner approved a fresh backup-then-seed of the synthetic live InfinityFree database using these env values; no password is stored in tracked files.

## Requirements

- **Local development/tests:** PHP 8.4 with `pdo_sqlite`, `pdo_pgsql`, `pdo_mysql`, Composer, Node 22/npm.
- **Docker stack:** Docker Engine/Compose (Docker Desktop/WSL or Linux host). Tested versions: Laravel 12.77.0, PHP 8.4.29 container (8.4.23 host), `postgres:17-alpine` (PostgreSQL 17.12), `redis:7-alpine` (Redis 7.4.12), `dunglas/frankenphp:1-php8.4`, Node 22 build stage.
- **Optional public origin:** Cloudflare account/zone, authorised hostname containing student ID `S79000`, named tunnel token. See deployment docs.

## Quick start — Docker + PostgreSQL (primary Level 4 path)

```bash
# 1. Create private environment file (never commit .env)
cp .env.production.example .env
chmod 600 .env

# 2. Generate a 32-byte base64 key without needing host vendor/, then put the
#    printed APP_KEY=... line into .env (do not commit .env):
printf 'APP_KEY=base64:%s\n' "$(openssl rand -base64 32)"

# 3. Edit .env: set private DB_PASSWORD, REDIS_PASSWORD,
#    DEMO_CHIEF_PASSWORD, DEMO_TECHNICIAN_PASSWORD, DEMO_VIEWER_PASSWORD.
#    For public HTTPS use set APP_URL=https://s79000-cmms.<authorised-domain>
#    and CLOUDFLARE_TUNNEL_TOKEN after creating the tunnel.

# 4. Validate, build/start and seed synthetic data
docker compose config --quiet
docker compose up --build -d
docker compose exec -T app php artisan db:seed --force

# 5. Verify local origin
curl -fsS http://127.0.0.1:8080/up
# Open http://127.0.0.1:8080/login and sign in with a demo account
```

On first startup `migrate` runs `php artisan migrate --force` after PostgreSQL and Redis are healthy, then `app` starts behind Caddy on container port 80. Compose publishes the app only on loopback `127.0.0.1:8080` and PostgreSQL only on loopback `127.0.0.1:5433` for local admin/tests. Queue worker and scheduler run as separate services sharing the image.

To enable Cloudflare Tunnel locally/on an approved host:

```bash
# Put CLOUDFLARE_TUNNEL_TOKEN in untracked .env; route hostname to http://app:80
docker compose --profile tunnel up -d --build
```

Full instructions, architecture diagram and pre-deployment checklist: `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`.

### Typical Compose operations

```bash
docker compose ps
docker compose logs --tail=80 app cloudflared
docker compose exec -T app php artisan migrate --force
docker compose exec -T app php artisan db:seed --force
docker compose down          # keeps named volumes/data
# WARNING: docker compose down -v deletes local volumes; only use on a disposable test stack
```

### PostgreSQL backup and verified restore

```bash
# Backup custom-format dump outside the DB volume; dump is untracked/sensitive
scripts/postgres-backup.sh /secure/path/outside/volume

# Non-destructive drill: backup, mutate sentinel, restore into separate empty DB,
# compare summary, verify Laravel/app reads; prints RESTORE_DRILL=PASS
scripts/verify-restore.sh
```

From WSL accessing Docker Desktop on Windows, prefix with:
`DOCKER_BIN="/mnt/c/Program Files/Docker/Docker/resources/bin/docker.exe"`.

Restore/recovery detail and evidence: `docs/deployment/RESTORE_EVIDENCE.md`, `docs/testing/TEST_RUN_2026-12-22.md`.

## Local non-Docker development

```bash
composer install
cp .env.example .env
php artisan key:generate
# .env defaults to SQLite; create database/database.sqlite for local use
# Fill DEMO_*_PASSWORD values before seeding.
touch database/database.sqlite
php artisan migrate:fresh --seed
npm ci --legacy-peer-deps --no-audit --no-fund
npm run build
php artisan serve
# Open the local URL printed by the command (developer-only; not a public demo address)
```

## Test execution

```bash
# SQLite in-memory full suite (89 tests / 553 assertions in final tag v1.1.0-level4, 23 Dec 2026)
php artisan test --do-not-cache-result
```

PostgreSQL 17 full suite (separate test DB, never the marking DB):

```bash
# Start Compose postgres; create a separate empty test DB with the Compose DB user
docker compose up -d postgres redis
docker compose exec -T postgres createdb -U "$DB_USERNAME" aab_cmms_test

DB_CONNECTION=pgsql DB_HOST=127.0.0.1 DB_PORT=5433 \
DB_DATABASE=aab_cmms_test DB_USERNAME="$DB_USERNAME" DB_PASSWORD="$DB_PASSWORD" \
php artisan test --do-not-cache-result
```

(Use values from your untracked `.env`; the example uses default Compose names only if configured.) Final tag `v1.1.0-level4` (23 Dec 2026): **89 passed (553 assertions)** on both SQLite and PostgreSQL 17 — adds the MAN display-branding migration test on top of follow-up `280c283` (**88 passed / 537 assertions**) and release `7d5a71b` (**84 passed / 500 assertions**). See mapping to manual TC01–TC20 plus follow-up checks in `docs/testing/TEST_REGISTER.md` and commands/results in `docs/testing/TEST_RUN_2026-12-22.md` (§§1–11).

## Key project documentation

| Document | Contents |
|---|---|
| `AGENTS.md` | Persistent project guidance/rules for AI-assisted development |
| `.agents/skills/cmms-schedule-review/SKILL.md` | Reusable schedule/due-engine review skill |
| `docs/requirements/REQUIREMENTS.md` | Fictional vessel, scope, roles, assumptions and requirement-to-code-to-test traceability |
| `docs/architecture/DATA_MODEL.md` | ER diagram, constraints, transactions, audit/stock/closure integrity |
| `docs/deployment/CLOUDFLARE_DEPLOYMENT.md` | PostgreSQL/Docker/Cloudflare origin deployment, HTTPS tunnel, persistence, security, rollback |
| `docs/deployment/RESTORE_EVIDENCE.md` | Verified restore drill and recovery runbook |
| `docs/security/SECURITY.md` | Role matrix, secret handling, credential exposure/rotation steps |
| `docs/testing/TEST_REGISTER.md` | TC01–TC20 expected vs observed evidence and honest limitations |
| `docs/testing/TEST_RUN_2026-12-22.md` | Exact verification runs, defect corrections, persistence/restore/clean-env logs |
| `docs/ai/AI_WORKFLOW.md` | Tools, two bounded AI roles, review gates, limitations |
| `docs/ai/AI_DECISION_RECORDS.md` | Six substantive decision records with review/verification |
| `docs/ai/MCP_EVIDENCE.md` | Read-only Cloudflare docs MCP initialize/tools/list/call evidence and config |
| `docs/report/REPORT.md` | Final report draft structured for rubric C1–C9 |
| `docs/report/USER_GUIDE.md` | Task-based user/administrator instructions |
| `docs/report/D1_D7_WORKBOOK.md` | Responses to the issued evidence template sections (charter, requirements, AI, tests, deployment, security, demo) |
| `INFINITYFREE.md` | Preserved live shared-hosting link, limitations, update/rollback notes |
| `DEPLOYMENT.md` | Condensed deployment reference (links to detail) |

## Preserved public link and hosting notes

- The required link [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) is **unchanged**. InfinityFree uses shared MySQL/MariaDB hosting, not the required PostgreSQL/Docker origin stack.
- This repository keeps SQLite/MySQL compatibility and migrations so the existing deployment is not broken by the code changes, but **the local PostgreSQL/Docker/Cloudflare path is the Level 4 architecture**.
- No FTP/MySQL/Cloudflare credentials are stored in the repository. The 22 Dec 2026 InfinityFree deployment was done after a verified full database/file backup and used a temporary token-protected script that self-deleted; temporary deployment credentials were removed afterward. For future updates, back up first and follow `INFINITYFREE.md`.
- The InfinityFree URL was confirmed live in the owner's browser on 22 Dec 2026; plain agent HTTP fetches can still hit InfinityFree's JavaScript challenge/TLS filtering, so browser checks are used for that host.
- Earlier demo credentials appeared in tracked docs/code/chat. They have been removed from current tracked files/test fixtures and moved to untracked env configuration, but **earlier Git history still requires credential rotation and, if publishing publicly, history cleanup with owner approval** — see `docs/security/SECURITY.md`.

## Known limitations

- No live Cloudflare student hostname was provisioned; owner must complete external deployment/evidence for that optional PostgreSQL/Docker/Cloudflare origin route (TC20 remains partly open for the Cloudflare hostname).
- InfinityFree is live with this release (owner browser-verified 22 Dec 2026) as the preserved public demo on shared MySQL/MariaDB; live role/workflow checks were smoke-tested via admin/dashboard while the full rule suite is automated on SQLite + PostgreSQL.
- Meter rollover/replacement correction is not implemented; cumulative readings that decrease are rejected.
- Closed work orders are retained history; no reopen/correction workflow is implemented.
- Month/year calendar intervals use Carbon date arithmetic (manual fixed examples use integer days); end-of-month semantics are not a manufacturer rule.
- InfinityFree MySQL path is legacy/public-demo compatibility, not a substitute for PostgreSQL in the Level 4 architecture.

## References

Manual references [T10] Docker Compose, [T11] Docker secrets, [T12]/[T13] PostgreSQL backup/restore, [T14] Cloudflare Tunnel, [T23] AGENTS.md, [T24]/[T25] skills, [T27]/[T28] MCP, [T35] Docker Desktop licensing; maritime context [M1] IMO ISM Code overview and [M2] AMSA planned-maintenance notice. These inform context/process only and do not approve equipment intervals or the fictional vessel.
