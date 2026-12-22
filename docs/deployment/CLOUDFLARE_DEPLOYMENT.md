# Cloudflare Tunnel deployment path (PostgreSQL + Docker origin)

This is the Level 4 recommended origin-host design from the manual: **Docker Compose runs the Laravel/FrankenPHP app, PostgreSQL 17 and Redis on an approved always-on host; Cloudflare Tunnel publishes the app at an authorised student hostname under HTTPS.**

> **Current release status (22 Dec 2026):** the Docker/PostgreSQL setup, clean install, migration/seed, full tests, persistence and restore were verified locally. The **public Cloudflare hostname is not live** because an authorised hostname, Cloudflare account/tunnel and host were not available in this session. The existing public demo URL [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) was preserved unchanged and the Level 4 release was deployed there on 22 Dec 2026 after verified backup/reset; owner browser checks confirmed `/up`, `/login`, Chief Engineer dashboard and `/.env` 404 (see `INFINITYFREE.md`).

## 1. Architecture and data locations

```text
Browser (HTTPS)
  │
  ▼
Cloudflare edge TLS + authorised student hostname (e.g. s79000-cmms.<approved-domain>)
  │  outbound-only named tunnel
  ▼
cloudflared container (profile: tunnel, token from untracked .env)
  │  http://app:80 on private Compose network 172.28.0.0/16
  ▼
app container (FrankenPHP + Caddy :80, auto_https off)
  ├── private PostgreSQL 17 (postgres:17-alpine) ── volume postgres_data
  └── private Redis 7 (redis:7-alpine) ─────────── volume redis_data
          │
          └── backup copies outside the Docker volume (host path, owner-protected)

Public host mapping: 127.0.0.1:8080 → app:80  (local health/admin only)
PostgreSQL host mapping: 127.0.0.1:5433 → postgres:5432 (local admin/tests only)
```

- **Secrets live in:** untracked `.env` on the host (chmod 600), never in Git/build context.
- **Application data lives in:** PostgreSQL volume `postgres_data`; Redis volume `redis_data`; uploaded public files in `storage_public`.
- **Backups live in:** a host directory outside the only database volume, with restricted permissions and encryption/offsite copy as appropriate. Do not commit dumps.
- **Health dependencies:** `postgres` and `redis` health checks gate `migrate`; `migrate` completes before `app`, `queue`, `scheduler`; `app` health check gates `cloudflared`.

Docker Desktop licensing/education terms should be confirmed for the host used ([T35]); Docker Engine on a Linux host can also run the same Compose file.

## 2. Prerequisites

1. An approved always-on host running Docker Engine/Compose (or Docker Desktop with WSL integration) with outbound internet access.
2. An authorised hostname containing student ID **S79000**, e.g. `s79000-cmms.<lecturer-approved-domain>` (lowercase consistently). Do not claim availability/ownership until DNS/registrar confirms it.
3. Cloudflare account/zone access for that hostname (or a lecturer-managed subdomain) with permission to create a named Tunnel and route.
4. `cloudflared` connector token stored privately.
5. Private synthetic demo account passwords to place in `.env` (do not reuse production/personal passwords).

## 3. One-time configuration

```bash
# From clean checkout
cp .env.production.example .env
chmod 600 .env
# Generate an APP_KEY without needing host vendor/ or writing secret values into tracked files:
printf 'APP_KEY=base64:%s\n' "$(openssl rand -base64 32)"
# Put the generated APP_KEY=base64:... line into .env
# Fill private values in .env:
#   APP_URL=https://s79000-cmms.<approved-domain>
#   DB_PASSWORD=<strong unique password>
#   REDIS_PASSWORD=<strong unique password>
#   DEMO_CHIEF_PASSWORD / DEMO_TECHNICIAN_PASSWORD / DEMO_VIEWER_PASSWORD
#   CLOUDFLARE_TUNNEL_TOKEN=<named tunnel token>
```

Relevant `.env` defaults from `.env.production.example`:

- `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` points to the final HTTPS hostname.
- `APP_TIMEZONE=Asia/Kuala_Lumpur`, `DB_CONNECTION=pgsql`, `DB_HOST=postgres`, `DB_PORT=5432`.
- `SESSION_SECURE_COOKIE=true`, `TRUSTED_PROXIES=172.28.0.0/16` (matches Compose network).
- `LOG_CHANNEL=stderr`, `LOG_LEVEL=warning`.

### Cloudflare Tunnel route (dashboard)

Per Cloudflare Tunnel "Get started" / "Create remote tunnel" guidance obtained via read-only MCP (see `docs/ai/MCP_EVIDENCE.md`):

1. In Cloudflare dashboard → **Networking → Tunnels**, create/select the named tunnel; copy its token into `.env`.
2. **Routes → Add route → Published application**.
3. **Hostname:** the authorised student hostname, e.g. `s79000-cmms.<approved-domain>`.
4. **Service URL:** `http://app:80` when `cloudflared` runs as the Compose `tunnel` profile service. If running `cloudflared` separately on the host, use `http://localhost:8080` (the app loopback publish).
5. Save the route. Do not point it to PostgreSQL/Redis.

## 4. Build, start and seed

```bash
# Validate Compose interpolation/configuration
docker compose config --quiet

# Start local-only origin first (app + postgres + redis + migrate + queue + scheduler)
docker compose up --build -d

# Apply migrations happen automatically; one-time seed of synthetic data:
docker compose exec -T app php artisan db:seed --force

# Check local health and login page
curl -fsS http://127.0.0.1:8080/up
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/login   # 200
docker compose ps
```

Expected seed: 1 fictional vessel, 10 assets, 8 plans (3 calendar / 3 running-hour / 2 dual), 6 work orders, 6 inventory items, 3 users/roles. Seeding fails fast if `DEMO_*_PASSWORD` values are missing.

Then enable the tunnel profile:

```bash
docker compose --profile tunnel up -d --build
docker compose ps
docker compose logs --tail=80 app cloudflared
```

From a second network/device, open `https://<authorised-student-hostname>/login` and verify:

- valid HTTPS certificate and correct release/timezone;
- login as Chief Engineer/Technician/Viewer with private credentials;
- an allowed action (e.g. Chief dashboard/plan view) and a denied action (e.g. technician close or viewer direct update) behave per role;
- `/up` responds 200 on the public hostname;
- record the public URL, deployment date and final commit/tag. Provide marking credentials only through the approved private channel.

## 5. Persistence, backups and recovery

- Data persists in named volumes `postgres_data` and `redis_data`; the app has `storage_public`.
- Container/stack restart without `-v` keeps data. Verify with a synthetic marker, `docker compose down` then `docker compose up -d`, and reload the record (TC17 evidence).
- Backup from a running stack **outside** the DB volume:

```bash
scripts/postgres-backup.sh /secure/path/outside/volume
# custom-format dump + .sha256; protect as sensitive; never commit
```

- Verified restore into a **separate empty database** (TC18):

```bash
# Requires seeded/running Compose postgres; creates draft DB aab_cmms_restore_check,
# logs in as current synthetic app DB user, restores, compares summary and reads via Laravel.
scripts/verify-restore.sh
```

Script details and observed output are in `docs/deployment/RESTORE_EVIDENCE.md` and `docs/testing/TEST_RUN_2026-12-22.md`. For disaster recovery into a fresh host, start PostgreSQL with the target DB/user, create an empty DB, restore with `scripts/postgres-restore.sh <dump> <target-db>`, verify counts/selected values, then start the app and test login/workflow. Keep the recovery dump outside the only database volume.

## 6. Updates and rollback

1. Take and checksum a backup before schema-changing updates.
2. Pull/checkout reviewed release, run `npm run build`/tests and `docker compose build`.
3. `docker compose up -d` applies new migrations through `migrate`; if migration fails, app does not start due `service_completed_successfully`.
4. Verify `/up`, login and one representative workflow. Keep previous source revision/tag and pre-update dump for rollback; do not test restore over the marking database.
5. Rotate any credential exposed in logs/chat and remove it from source/history with owner approval.

## 7. Security controls to maintain

- Do not publish ports `5432`/`6379` on a public interface. Default Compose publishes PostgreSQL only on `127.0.0.1:5433` for local admin/tests; remove that mapping on a remote host if not needed.
- App port is published only on `127.0.0.1:8080`; public access is through Cloudflare Tunnel only.
- Keep `APP_DEBUG=false`, `APP_ENV=production`, strong `APP_KEY`/DB/Redis/demo passwords, and TLS at Cloudflare; `SESSION_SECURE_COOKIE=true`.
- `cloudflared` token must stay in untracked `.env`/host secret store. If exposed, rotate/delete the tunnel token and recreate/update the connector.
- Docker build context excludes `.env`, tests, SQLite files, logs and dumps; review uploaded evidence for secrets.

## 8. Cost and operational notes

- Actual hosting/domain/Cloudflare costs depend on the owner's approved providers; no paid service was purchased by this repository. Record actual costs/quotas before choosing.
- An always-on host is still required for the origin; a tunnel does not supply the computer running the app/database.
- If the public host is unavailable near marking, preserve the release, backup and failure evidence, and follow the lecturer's contingency/private-channel instructions; do not misrepresent an unavailable host as currently working.

## 9. Current verification status checklist

- [x] Docker Compose config validates, build/up succeeds locally
- [x] PostgreSQL 17 migrations/seed and test suite pass (release `7d5a71b`: 84 tests/500 assertions; 23 Dec 2026 follow-up commit `280c283`: 88 tests/537 assertions on SQLite and PostgreSQL 17)
- [x] Persistence across restart verified (marker survives `down`/`up` without `-v`)
- [x] Backup/restore verified into separate empty database; Laravel read + HTTP login on restored DB
- [x] Clean install from documented steps verified; full HTTP lifecycle worked
- [x] Read-only Cloudflare docs MCP used to confirm tunnel published-route/service URL guidance
- [ ] Authorised Cloudflare student hostname live from second network/device (owner account/host/token required)
- [x] Existing InfinityFree URL backup, Level 4 deploy and browser smoke check completed 22 Dec 2026; see `INFINITYFREE.md` and `docs/testing/TEST_RUN_2026-12-22.md` §7
- [ ] Credentials previously exposed in earlier chat/history rotated by owner and Git history cleaned if pushing publicly
