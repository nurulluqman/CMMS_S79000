# Deployment reference — AAB Shipyard CMMS

This file is a concise index. Full instructions and evidence:

- **Level 4 origin deployment (Docker + PostgreSQL 17 + Cloudflare Tunnel):** `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`
- **Verified backup/restore and disaster recovery:** `docs/deployment/RESTORE_EVIDENCE.md`
- **Test results and TC01–TC20 register:** `docs/testing/TEST_REGISTER.md`, `docs/testing/TEST_RUN_2026-12-22.md`
- **Preserved public InfinityFree link:** `INFINITYFREE.md`
- **Security and credential rotation:** `docs/security/SECURITY.md`

## Quick commands

```bash
cp .env.production.example .env        # then fill private values; never commit
php artisan key:generate --show        # put into APP_KEY=...
docker compose config --quiet
docker compose up --build -d
docker compose exec -T app php artisan db:seed --force
curl -fsS http://127.0.0.1:8080/up

# Optional Cloudflare Tunnel after setting CLOUDFLARE_TUNNEL_TOKEN and route to http://app:80
docker compose --profile tunnel up -d --build
```

## Services

| Service | Image/build | Exposure | Persistence |
|---|---|---|---|
| `app` | built from `Dockerfile` (`dunglas/frankenphp:1-php8.4` + pdo_pgsql/redis/etc) | `127.0.0.1:8080:80` only by default; Cloudflare route targets `app:80` | `storage_public` volume; app code baked in image |
| `migrate` | same app image, `php artisan migrate --force --no-interaction` | none; one-shot `restart: "no"` | none |
| `queue` | same app image, `php artisan queue:work --sleep=3 --tries=3 --max-time=3600` | none | uses Redis/DB |
| `scheduler` | same app image, `php artisan schedule:work` | none | uses Redis/DB |
| `postgres` | `postgres:17-alpine` | `127.0.0.1:5433:5432` loopback-only for local admin/tests; remove mapping on remote host if not needed | `postgres_data:/var/lib/postgresql/data` |
| `redis` | `redis:7-alpine` with password + appendonly | internal Compose network | `redis_data:/data` |
| `cloudflared` | `cloudflare/cloudflared:latest` (profile `tunnel`; pin digest after approved pull) | outbound connector only | none |

`app` starts after `postgres`/`redis` are healthy and `migrate` completed. Docker build context excludes `.env`, tests, SQLite files, logs and dumps via `.dockerignore`.

## Seed credentials

Demo emails: `admin@aab.test` (Chief Engineer), `user@aab.test` (Technician), `viewer@aab.test` (Viewer). Synthetic demo passwords must be set as `DEMO_CHIEF_PASSWORD`, `DEMO_TECHNICIAN_PASSWORD`, `DEMO_VIEWER_PASSWORD` in untracked `.env` before `db:seed`; they are not published in this repository or report. Provide them to the lecturer only through the approved private channel.

## PostgreSQL tests

Create a separate empty test DB with the Compose user, then run host PHPUnit against the loopback port:

```bash
docker compose up -d postgres redis
docker compose exec -T postgres createdb -U <db-user> aab_cmms_test
DB_CONNECTION=pgsql DB_HOST=127.0.0.1 DB_PORT=5433 DB_DATABASE=aab_cmms_test \
DB_USERNAME=<db-user> DB_PASSWORD=<db-password> php artisan test --do-not-cache-result
```

Never use the marking/production database for tests. Last verified: 84 passed / 500 assertions on SQLite and PostgreSQL 17.

## Backup and restore

```bash
scripts/postgres-backup.sh /secure/path/outside/volume
scripts/verify-restore.sh
```

`verify-restore.sh` restores into a separate empty database (`aab_cmms_restore_check`), compares counts/selected plan/work-order/stock values, verifies Laravel reads restored records and reverts its source marker. Dumps are untracked and must never be committed.

## Current status / owner actions

- Preserved live link: [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) — unchanged; Level 4 release deployed 22 Dec 2026 after verified backup/reset, and browser-verified (`/up`, `/login`, Chief Engineer dashboard, `/.env` 404). See `INFINITYFREE.md` and `docs/testing/TEST_RUN_2026-12-22.md` §7.
- Docker/PostgreSQL/Cloudflare Tunnel configuration verified locally; public Cloudflare student hostname still requires an owner-approved host, authorised hostname containing `S79000`, and tunnel token. See `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`.
- Rotate previously exposed credentials and clean Git history before public sharing if needed (see `docs/security/SECURITY.md`). Do not commit `.env`, dumps, logs or SQLite files.
