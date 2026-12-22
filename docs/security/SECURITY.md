# Security, secrets and robustness

## 1. Role enforcement (server side)

| Capability | Chief Engineer | Technician | Viewer |
|---|---|---|---|
| View dashboard/work orders (scoped for Technician) | yes | assigned/supervised only | yes (read-only) |
| Create/edit plans and master data | yes | no | no |
| Create/edit work orders / assignments | yes | limited update of assigned orders | no |
| Start Open→In progress | yes | assigned/authorised | no |
| Submit In progress→Submitted | yes | assigned/authorised | no |
| Return Submitted→In progress with reason | yes | no | no |
| Close Submitted→Closed and advance baseline | yes (`work_orders.close`) | no (403) | no (403) |
| Record parts/labour on work order | yes | permitted assigned usage | no |
| Manage users/roles/audit | yes | no | no |
| View/export reports | yes | no | yes (read-only) |

Server enforcement is via Spatie permission middleware plus controller `authorize`/ownership checks and scoped queries. UI hiding is secondary. `WorkOrderLifecycleTest` and `AccessControlTest` verify direct requests return 403/validation errors without changing state.

## 2. Secrets and demo credentials

- **Tracked files contain no real secrets.** `.env`, database SQLite files, logs and backups are excluded by `.gitignore` and `.dockerignore`.
- The Login page lists the three synthetic demo emails/roles as click-to-fill email buttons, but no longer displays or offers quick-fill of demo passwords.
- `DatabaseSeeder` reads synthetic demo passwords from untracked `DEMO_CHIEF_PASSWORD`, `DEMO_TECHNICIAN_PASSWORD`, `DEMO_VIEWER_PASSWORD` through `config/demo.php`; seeding fails with a clear error if they are missing. `.env.example` and `.env.production.example` contain placeholders only.
- Tests generate run-random synthetic passwords in `tests/TestCase.php` and `tests/Feature/SettingsTest.php` (`Str::password(24)`); no old demo password literal remains in tracked test/application/docs files.
- Production must set a strong `APP_KEY`, unique `DB_PASSWORD` and `REDIS_PASSWORD`, and a real `CLOUDFLARE_TUNNEL_TOKEN` only in the untracked `.env`/host secret store. `.env.production.example` uses placeholders. Never commit or paste the real `.env`.
- Postgres uses its own Compose service credentials; it is not published on public interfaces. The loopback `127.0.0.1:5433` binding is for local administration/tests only.
- The app container publishes only `127.0.0.1:8080:80` by default; Cloudflare Tunnel reaches `app:80` on the fixed private Compose subnet with `TRUSTED_PROXIES=172.28.0.0/16`. Do not expose the Caddy port directly without reviewing proxy trust and TLS.

## 3. Credential exposure handling / rotation instructions

Earlier working notes indicate demo credentials appeared in tracked Login/README/DEPLOYMENT/seeder files. This release removes those tracked password literals from active code/docs and uses private env values. However, **removing from the latest file does not erase earlier Git history**. Before submission/public marking, the owner should:

1. Rotate the live InfinityFree database passwords for `admin@aab.test`, `user@aab.test`, `viewer@aab.test` through the application/Settings/DB mechanism; deliver new credentials to the lecturer only via the approved private channel.
2. Rotate InfinityFree hosting/FTP/MySQL control-panel passwords and any Cloudflare account token/password if previously shared in chat/logs. Store them in a password manager.
3. Replace `.env` values locally/host with fresh random secrets (`APP_KEY`, `DB_PASSWORD`, `REDIS_PASSWORD`, `DEMO_*_PASSWORD`, `CLOUDFLARE_TUNNEL_TOKEN`).
4. If the repository is pushed to a public remote, either start a clean history without leaked credentials or rewrite history with owner approval and force-push only after rotating all exposed credentials; deletion of the latest file alone is insufficient.
5. Review screenshots/logs before submission and redact tokens, cookies, emails, IPs if unnecessary, and credential values.

The application continues to use Laravel's password hashing (`Hash`/`hashed` cast), CSRF middleware, session cookie protection and standard validation. Keep `APP_DEBUG=false`, `APP_ENV=production`, `LOG_LEVEL=warning` in production and never return stack traces publicly.

## 4. Input validation and safe errors

- Laravel Form Request/controller validation rejects invalid plan intervals, missing baselines for active plans, invalid lifecycle transitions, missing return reasons, incomplete actual completion details, invalid meter values, negative/insufficient stock and wrong role requests.
- Eloquent/query builder parameter binding is used; no raw user input is concatenated into SQL. `scopeDue()` raw expressions contain fixed SQL fragments and bound values only.
- Errors are presented as field/session validation messages; API/HTTP failures use 403/404/422 appropriately. No partial update occurs on failed closure/stock operations.
- Unchanged/cumulative meter decreases are rejected with a useful validation error; no silent correction.

## 5. Least privilege and host hygiene

- Compose services: `app`, `migrate`, `queue`, `scheduler`, private `postgres`, private `redis`, optional `cloudflared`. `migrate` is a one-shot service with `restart: "no"`.
- Database/Redis ports are not exposed externally; only loopback for admin/test.
- Container image installs only required PHP extensions (`pdo_pgsql`, `pdo_mysql` for legacy compatibility, redis, bcmath, gd, intl, opcache, pcntl, zip).
- Backups are created outside the Docker volume on the host (`/tmp` in drill or an owner-selected secure location) and must be encrypted/protected as sensitive files. No dump is committed.
- Health checks gate startup: PostgreSQL (`pg_isready`), Redis (`redis-cli ping`) and app (`fsockopen` on port 80); `app` depends on healthy `postgres`/`redis` and successful `migrate`.
- Multi-stage build excludes `.env`, tests, SQLite files, logs and dumps from the image via `.dockerignore`.

## 6. Remaining security/operational limitations

- No MFA/SSO; demonstration auth is email/password with server-side roles.
- Closed work order correction/reopen workflow is not implemented; only history retention and controlled closure are in place.
- InfinityFree was backed up, deployed and browser-verified on 22 Dec 2026; temporary deployment credentials/token/script were removed afterward. Owner should still rotate previously exposed hosting/FTP/MySQL/demo credentials and clean earlier Git history where needed. Plain agent HTTP fetches hit InfinityFree's JS challenge/TLS filtering; this is provider bot filtering, not an application failure.
- Cloudflare Tunnel live credentials/route must be configured by the owner; repository only supplies the optional service definition and documentation.
