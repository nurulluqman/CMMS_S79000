# Project guidance — MAN Shipyard CMMS (MNA4003)

Build and maintain the MNA4003 fictional-vessel CMMS for student **S79000**.

- **Fictional vessel:** MV MAN Cendekia (one vessel, ten synthetic assets, eight plans: 3 calendar, 3 running-hour, 2 dual).
- **Display branding vs identifiers:** UI/docs/report use `MAN Shipyard CMMS` and `MV MAN Cendekia`; legacy synthetic identifiers remain `@aab.test` demo emails, `AAB-TV-01`, yard code `AAB`, `AAB-000x`, `SN-AAB-xxx` and `aab_cmms`/`aab-cmms` database/container names. Do not rename those identifiers without an owner-approved migration and live-data plan.
- **Application roles only:** `Chief Engineer`, `Technician`, `Viewer`.
- **Work-order lifecycle only:** `OPEN` → `IN_PROGRESS` → `SUBMITTED` → `CLOSED` (displayed as Open, In progress, Submitted, Closed).
- **Timezone:** `Asia/Kuala_Lumpur`. Calendar due date = last completion date + interval days; running-hour due threshold = last meter + interval hours; dual plan due when **calendar OR hours** reaches threshold. Equality is **Due**; beyond it is **Overdue**. Missing baseline is never zero. A missing current meter makes the hours check **Incomplete** but preserves an already due/overdue calendar result.
- **Baseline rule:** Opening, starting, submitting, returning or generating a work order must not move the plan baseline. Only Chief Engineer closure advances the baseline, using the work order's **actual completion date** and **actual meter/hours**, in one transaction. Repeated closure must be idempotent.
- **Active order rule:** At most one active order (`OPEN`, `IN_PROGRESS`, `SUBMITTED`) per plan, enforced by application checks plus the database unique `active_plan_key`.
- **Stock rule:** Spare issue to a work order creates a signed negative movement (`issue`), rejects insufficient stock, and does not partially update stock, parts or movements on failure.
- **Meter rule:** Reject unexplained cumulative meter decreases; do not silently accept or silently overwrite.
- **Audit/security rule:** Enforce every role and ownership check on the server for every request, including direct URLs. Never store real secrets or credentials in tracked files. Demo passwords come from untracked `DEMO_*_PASSWORD` environment variables.

## Required workflow before editing

1. Read the issued brief/manual/rubric and this file.
2. For schedule or due-engine work, use the repository skill at `.agents/skills/cmms-schedule-review/SKILL.md` and report expected vs observed behaviour before changing scope.
3. Use migrations for every schema change; update seed data and tests together.
4. Keep changes within the approved scope. Explain files changed, affected rules and verification commands.
5. Never run destructive database commands against a live/public database; use isolated test databases or a separate Compose project.
6. Do not deploy, rotate account credentials, commit, push or expose secrets without explicit owner review.

## Project commands

### Local SQLite test suite

```bash
php artisan test --do-not-cache-result
```

### Frontend build/type check

```bash
npm ci --legacy-peer-deps --no-audit --no-fund
npm run build
```

### PostgreSQL + Docker stack

```bash
# On a clean checkout: create untracked .env from .env.production.example,
# fill APP_KEY, DB_PASSWORD, REDIS_PASSWORD, DEMO_*_PASSWORD and APP_URL.
docker compose config --quiet
docker compose up --build -d
docker compose exec app php artisan db:seed --force
curl -fsS http://127.0.0.1:8080/up
```

- The web origin listens on port 80 inside the container, published only on `127.0.0.1:8080` by default.
- PostgreSQL 17 is private on the Compose network; its port is bound only to `127.0.0.1:5433` for local administration.
- The optional `cloudflared` service is enabled with `docker compose --profile tunnel up -d --build` after putting a named tunnel token in the untracked `.env`. Route the authorised student hostname to `http://app:80`.
- Public demo link preserved separately: `https://cmms-s79000.infinityfree.me/login` (InfinityFree; not the PostgreSQL/Docker origin path).

### PostgreSQL test suite

Create a separate test database (never reuse the marking database), then run tests against it through the local-only port:

```bash
docker compose exec -T postgres createdb -U "$DB_USERNAME" aab_cmms_test
DB_CONNECTION=pgsql DB_HOST=127.0.0.1 DB_PORT=5433 \
DB_DATABASE=aab_cmms_test DB_USERNAME="$DB_USERNAME" DB_PASSWORD="$DB_PASSWORD" \
php artisan test --do-not-cache-result
```

### Backup / restore drill

```bash
# Backup (dump is untracked/gitignored; never commit it)
scripts/postgres-backup.sh /tmp/aab-cmms-backups

# Non-destructive drill: backup, mutate, restore, verify sentinel and counts
scripts/verify-restore.sh
```

Use `DOCKER_BIN="/mnt/c/Program Files/Docker/Docker/resources/bin/docker.exe"` when Docker Desktop is accessed from WSL.

## Definition of done

- The changed rule is enforced on the server, not only by hiding UI controls.
- Relevant tests pass on SQLite **and** PostgreSQL; `npm run build` passes when frontend files change.
- Migrations work from a clean PostgreSQL database and seed data matches exact counts (1 vessel, 10 assets, 8 plans, 6 work orders, 6 inventory items, 3 users/roles).
- Documentation/evidence is updated with expected and observed results and redacted logs.
- `git diff` contains no `.env`, SQLite file, log, dump, token or real credential.

## AI workflow

See `docs/ai/AI_WORKFLOW.md`, `docs/ai/AI_DECISION_RECORDS.md` and `docs/ai/MCP_EVIDENCE.md`. Use bounded read-only review before implementation, then verify suggestions against tests and database facts.
