# InfinityFree shared hosting — preserved public demo link

The existing public demo is hosted on **InfinityFree** free shared hosting:

- **URL (must remain unchanged):** <https://cmms-s79000.infinityfree.me/login>
- **Student identifier in hostname:** `s79000` (matches student ID for the project).
- **Web root:** `htdocs`
- **PHP:** 8.4 (LiteSpeed)
- **Database:** InfinityFree-provided MySQL/MariaDB (credentials in hosting control panel only)

The site runs on InfinityFree's servers, so the public link can stay online when the development laptop is off. No `php artisan serve`, Cloudflare Tunnel or local process is needed for this legacy path.

> **Architecture note for MNA4003 Level 4:** InfinityFree shared hosting is **not** the required PostgreSQL + Docker origin path. It is preserved because the user requires the exact public link to remain available. The reproducible PostgreSQL 17 + Docker Compose + optional Cloudflare Tunnel path is documented in `docs/deployment/CLOUDFLARE_DEPLOYMENT.md` and README.

> **Current status (22 Dec 2026):** The URL was preserved and the Level 4 release is now deployed to InfinityFree with owner approval. Before deployment, a full phpMyAdmin export (30 tables, ~158 KB SQL) and a remote file backup (253 non-vendor files plus listing; unchanged `vendor/` and `composer.lock` verified) were saved privately outside the repository. The old synthetic database was then reset and seeded with the exact Level 4 dataset via a temporary token-protected PHP script that self-deleted; the server's original `.env` and root `.htaccess` were preserved byte-for-byte. Owner browser checks confirmed `/up` (“Application up”), `/login` (manual password, no quick-fill), a successful Chief Engineer login with the expected dashboard, and `/.env` returning 404. See `docs/testing/TEST_RUN_2026-12-22.md` §7 for observed results, limitations and rollback details.

> Credentials (FTP/account password, MySQL password, `APP_KEY`, demo passwords) are **not** stored in this repository. Keep them in the hosting control panel/password manager and server-side `.env` only. If previously shared in chat/docs, rotate them; deleting a tracked file does not erase Git history.

## Follow-up deployment — 23 December 2026

- **Scope:** follow-up commit `280c283` (docs sync `2b4e943`) — closed-work-order/active-plan server guards, UI readability polish, click-to-fill demo-account email panel on Login, and clickable README/docs links. **No database migration, seed, schema, live database, server `.env` or `.htaccess` was changed; no data reset was performed.**
- **Private pre-deploy backup:** untracked `backups/infinityfree-followup-2026-12-23/` contains the server `.env` (1014 bytes), `.htaccess` (105 bytes) and all 20 previously existing target files that would be overwritten (22 files total, SHA-256 manifest `backup-existing-files.json`). The prior 22 Dec full database export/file backup remains retained privately.
- **Upload:** 89 files via FTP: 70 `public/build/` files (manifest + rebuilt assets), 2 PHP controllers (`WorkOrderController.php`, `MaintenancePlanController.php`) and 17 `resources/js/` source files. Build assets were uploaded before `public/build/manifest.json` (uploaded last); old hashed assets were left in place for rollback. No `vendor/`, tests, `.env` or `.htaccess` was uploaded.
- **Verification:** all 89 remote file sizes matched local files after repair of an initial FTP batch that left 29 files at zero bytes (those 29 were re-uploaded). SHA-256 was re-checked against remote bytes for `public/build/manifest.json`, `app/Http/Controllers/WorkOrderController.php` and `public/build/assets/Login-DcceITdQ.js`. Agent HTTPS fetch from WSL still hit InfinityFree TLS EOF/challenge filtering, so **owner browser confirmation of the latest `/login` panel is pending and authoritative**.
- **Rollback:** restore the backed-up old `public/build/manifest.json` and any overwritten assets/controllers; old hashed assets remain on the server. No database rollback is required for this follow-up. The untracked backup folder contains the server `.env` and must never be committed or archived.
- **Security action:** the FTP password supplied for this deployment was shared in chat; rotate it in the InfinityFree control panel/password manager now. The untracked `.env.deploy.local` helper was deleted after deployment.

## MAN display rebrand — live deployment completed (23 December 2026, final tag `v1.1.1-level4`)

- **Final tag:** `v1.1.1-level4` changes UI/docs/report display branding to **MAN Shipyard CMMS** and **MV MAN Cendekia**. Legacy identifiers remain unchanged (`@aab.test` demo emails, `AAB-TV-01`, yard code `AAB`, `AAB-000x` employee numbers, `SN-AAB-xxx`, DB/container names `aab_cmms`/`aab-cmms`).
- **Migration:** `2026_12_23_000001_rebrand_man_shipyard_display_names.php` updates existing seeded display strings only (`settings.app_name`, yard name, vessel name/description, seeded user display names by unchanged email, work-order descriptions). No schema or account/role change; no demo password change.
- **Pre-deploy backup (private, untracked):** fresh live `.env` (1014 bytes, byte-identical to 23 Dec backup), root/public `.htaccess`, existing target files to be overwritten (manifest, CSS, middleware) and an affected-table display snapshot (`database-display-backup.json`, 50,116 bytes: settings 5, lookups 79, vessels 1, users 3, work_orders 6, migrations 12) were saved under `/home/luqma/laravel/CMMS_S79000/backups/infinityfree-man-rebrand-2026-12-23/`. Never commit/archive this private folder. The remote snapshot file was deleted after download.
- **Upload:** 73 files via FTP — 70 `public/build/` files (69 assets + `manifest.json` uploaded last), `app/Http/Middleware/HandleInertiaRequests.php`, the new display-only migration, and updated server `.env` (`APP_NAME`/`MAIL_FROM_NAME` = `MAN Shipyard CMMS`). `.htaccess`, `vendor` and existing hashed build assets were preserved. All 72 non-manifest remote sizes matched local after FTP zero-byte retries; remote SHA-256 matched for manifest, `Login-BVLnrIds.js`, `GuestLayout-BiX--b3R.js`, `AuthenticatedLayout-B3SlnbVL.js` and middleware.
- **Migration result:** temporary token-protected PHP script ran `migrate --force`: `MIGRATE_EXIT=0`, `2026_12_23_000001_rebrand_man_shipyard_display_names ... DONE (14.37ms)`. Observed checks: migration recorded `true`; `app_name = MAN Shipyard CMMS`; yard code `AAB` name `MAN Shipyard`; vessel code `AAB-TV-01` name `MV MAN Cendekia`; users `admin@aab.test`/`user@aab.test`/`viewer@aab.test` named `MAN Chief Engineer`/`MAN Technician`/`MAN Viewer` with employee numbers `AAB-0001/0002/0003`; asset serial `SN-AAB-001`; counts 3 users, 10 assets, 8 plans, 6 work orders, 6 inventory; work-order descriptions with MAN brand = 6, legacy AAB brand = 0. No reset/seed/schema change.
- **Live verification (23 Dec 2026):** WSL direct HTTPS still hit InfinityFree TLS EOF/filtering, so an external renderer (`r.jina.ai`) was used: `/up` title `MAN Shipyard CMMS` with "Application up"; `/login` title `Sign in - MAN Shipyard CMMS`, visible `MAN Shipyard`, **no** `AAB Shipyard`, and Demo accounts panel with no passwords. Direct owner browser confirmation of click-to-fill email buttons/dashboard/role flows remains required. `/.env` protection was not changed from the prior 404 check.
- **Cleanup/security:** temporary deploy script and remote DB snapshot deleted; untracked `.env.deploy.local` and temporary token metadata deleted. The FTP/vPanel password was shared in chat again for this deployment — **rotate it immediately** in InfinityFree/control panel. Private backup contains server `.env` and DB snapshot; never commit/archive.
- **Remaining owner actions:** rotate FTP/vPanel password, verify latest live login buttons/role flows in a browser, record the 15-minute video, sign the declaration and submit.
## How this deployment is structured

```text
htdocs/
├── .htaccess              # rewrites / -> /public/ and /storage/* -> storage/app/public/*
├── .env                   # production config (private, never tracked/uploaded from repo)
├── app/
├── bootstrap/
├── config/
├── database/              # migrations only (no SQLite DB)
├── public/
│   ├── .htaccess          # standard Laravel front-controller rules
│   ├── index.php
│   └── build/             # compiled Vite assets (npm run build)
├── resources/
├── routes/
├── storage/
│   ├── app/public/        # uploaded work-order attachments
│   ├── framework/         # file sessions, cache, compiled views
│   └── logs/
└── vendor/                # production Composer dependencies only
```

`htdocs/.htaccess`:

```apache
RewriteEngine On
RewriteRule ^storage/(.*)$ /storage/app/public/$1 [END]
RewriteRule (.*) /public/$1 [L]
```

Why this setup:

- InfinityFree fixes the web root to `htdocs`; the rewrite sends requests through `public/` so `.env`, `vendor/`, `storage/logs/` and source files are not directly served.
- InfinityFree does not support symlinks, so `public/storage` is not used; `/storage/...` maps to `storage/app/public/...`.
- No SSH, Composer, Node, cron, queue worker or Redis on the free plan. Build dependencies/frontend assets locally and upload ready to run.
- Runtime settings on this host: `SESSION_DRIVER=file`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync`, `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`.
- HTTPS is terminated by InfinityFree with `HTTPS=on` visible to PHP; `TRUSTED_PROXIES` stays empty for this host. Do not reuse the Docker reverse-proxy value `172.28.0.0/16` on InfinityFree unless the host setup actually uses that proxy.
- Because InfinityFree uses MySQL/MariaDB, the shared migration paths remain dual-compatible (`MySQL/PostgreSQL/SQLite` where practical). The required PostgreSQL verification was performed on the Docker Compose path, not on this shared host.

## First deployment (historical, already completed)

1. Created the InfinityFree hosting account and MySQL database.
2. Built a production package locally (`composer install --no-dev --prefer-dist`, `npm run build`, excluded `node_modules`, tests, SQLite database and `public/storage`).
3. Applied schema and synthetic demo data to the InfinityFree MySQL database using a temporary one-time PHP script, then deleted the script.
4. Uploaded the package via FTP to `htdocs` with production `.env` and root `.htaccess`.
5. Verified `/login`, `/up`, `/dashboard`, assets, work orders, PM plans, inventory, reports, settings, exports, login and attachment upload/delete; protected files returned 404.

The historical deployment predates the Level 4 role/lifecycle alignment. Its remote database and uploaded code may still reflect the earlier release until the owner deploys this release.

## Deploying this release to InfinityFree (completed 22 Dec 2026)

Actual deployment record (22 Dec 2026):

- **Database backup:** full phpMyAdmin database export (`if0_43737286_CMMS_S79000.sql.zip`, 19 KB compressed / ~158 KB SQL, 30 `CREATE TABLE` statements, old schema with 10 migrations) verified before any destructive step; SHA-256 `1066156ebb4be14fd99d173e4c308a4f8fbb0906cad10d4f2cdd8207fde9b0dc`. Private copies of remote `.env` (1014 bytes) and root `.htaccess` (105 bytes) were saved in the untracked local backup.
- **File backup:** remote listing and all 253 non-vendor files under `/htdocs` downloaded to the private backup; `vendor/` was left untouched because remote `composer.json`/`composer.lock` already matched the release.
- **Release upload:** 98 changed/new files (application code, Level 4 migration/seeders, `config/demo.php`, rebuilt `public/build/` manifest and assets) uploaded via FTP. Server-side `.env`, root `.htaccess`, `vendor/`, `storage/` and unchanged files were not overwritten.
- **Schema/data reset:** owner-approved fresh migrate + seed ran on the live MySQL database through a temporary token-protected PHP script under `public/`; the script self-deleted after running and was confirmed absent by FTP. Temporary `DEMO_*` values were added to server `.env` for seeding only, then the original `.env` was restored byte-for-byte. Temporary deploy script, deploy token, `.env.deploy.local` credentials and result files were removed; backups remain untracked/private in `/backups/`.
- **Observed server result:** `DEPLOY_DB_OK`; counts 1 vessel, 10 assets, 8 maintenance plans (3 calendar, 3 meter, 2 dual), 6 work orders (OPEN 1, IN_PROGRESS 1, SUBMITTED 1, CLOSED 3), 6 inventory items, 3 users, 3 roles (`Chief Engineer`, `Technician`, `Viewer`), status lookup list `OPEN, IN_PROGRESS, SUBMITTED, CLOSED`; password-hash checks passed for all three demo emails; schema checks for `vessels`, `active_plan_key` and `meter_interval_hours` returned true.
- **Owner browser verification:** `/up` showed “Application up”; `/login` loaded and required manual password; Chief Engineer (`admin@aab.test`) login succeeded and the dashboard showed Active assets 10, Open work orders 3, PM due 6, Low stock 1, Maintenance cost RM 562.50, PM compliance 67%, Assets under maintenance 0; `/.env` returned 404.
- **Agent network limitation:** plain HTTP fetches from the agent environment still receive InfinityFree's JavaScript challenge/TLS EOF; this is bot/network filtering, not a site outage. Browser checks by the owner are authoritative for the public host. Automated feature tests (84 passed / 500 assertions on SQLite and PostgreSQL) cover role separation, lifecycle and integrity rules; owner should still capture live screenshots/recording and rotate previously exposed credentials.
- **Rollback (only with owner approval):** the pre-reset full DB export (`database-full.sql.zip`) and pre-change `htdocs/` non-vendor files are retained privately and untracked under `backups/infinityfree-2026-12-22/`. Rollback would restore the old DB through phpMyAdmin and re-upload the old application files while keeping server `.env`/`vendor`; that would revert the live demo to the legacy November schema/data, so it is a contingency only — do not restore it silently. Take a fresh backup of the current Level 4 database before any future change.

### Future release procedure

1. **Back up first:** phpMyAdmin export of the remote database and download `/htdocs/storage/app/public/` plus the private server `.env`. Store off-host privately.
2. **Prepare schema/data deliberately:** this release adds the Level 4 migration (`2026_12_22_000001_add_level4_schema.php`) and changes seeds/roles/statuses. `db:seed` on an existing remote database is **not** a safe incremental migration:
   - apply the new migration and convert/cleanup legacy roles, statuses (`APPROVED` → exact lifecycle) and seeded records with a reviewed plan;
   - do not blindly run `migrate:fresh --seed` against the live database unless a deliberate reset is approved;
   - existing demo account hashes should be rotated by the owner; new seed passwords are supplied via server env `DEMO_*` only for fresh seeding.
3. **Build locally:**
   ```bash
   npm ci --legacy-peer-deps --no-audit --no-fund
   npm run build
   composer install --no-dev --prefer-dist --no-interaction
   ```
   Do not upload `node_modules`, `tests`, `database/database.sqlite`, local `.env`, `public/storage`, logs, dumps or Cloudflare tokens.
4. **Upload changed files via FTP/control panel** (host/username from InfinityFree panel; no credentials in repo):
   - upload application changes into `/htdocs`;
   - upload rebuilt frontend into `/htdocs/public/build/`;
   - upload production `vendor/` only when `composer.lock` changes;
   - keep server-side `/htdocs/.env` and `/htdocs/.htaccess` intact and private.
   - For larger updates, zip/extract with a temporary token-protected script and **delete archive and script immediately**.
5. **Verify after deploy** from a second network/device:
   - [https://cmms-s79000.infinityfree.me/login](https://cmms-s79000.infinityfree.me/login) and [https://cmms-s79000.infinityfree.me/up](https://cmms-s79000.infinityfree.me/up);
   - login as Chief Engineer, Technician, Viewer with private credentials;
   - dashboard/plans/work-orders/inventory/reports; lifecycle and viewer-denied action;
   - attachment upload/delete; `/.env`, `/composer.json`, `/vendor/autoload.php`, `/artisan` return 404;
   - verify no demo password quick-fill remains on Login page.

### Database changes

If applying only migrations: review SQL generated for MySQL, import through phpMyAdmin, then verify exact role/status/seed alignment. If schema changes fail, rollback from the backup; do not leave partial live data.

## Backups

No automatic backups are guaranteed on the free plan.

- **Database:** phpMyAdmin → select database → Export → SQL (protect file; never commit).
- **Uploaded files:** download `/htdocs/storage/app/public/` via FTP.
- **Configuration:** private copy of server `.env` in a password manager/secure store.
- **Restore:** create/select target database, import SQL via phpMyAdmin, restore uploaded storage, then verify login/history/attachments. This is separate from the PostgreSQL custom-format restore evidence.

## Free-plan limits

- No SSH, Composer, cron, queue worker, Redis or symlinks.
- Daily hit limit and CPU/inode limits; accounts with no visitors for ~30 days may be deactivated (log in to InfinityFree dashboard to reactivate).
- No uptime SLA; owner browser checks confirmed it live on 22 Dec 2026, but plain automated fetches may hit the provider's JavaScript challenge/TLS filtering — verify in a browser and check provider status/account.
- PHP upload limit ~20 MB; app limits attachments to 10 MB.
- For reliable 24/7 PostgreSQL/Docker hosting, use an approved always-on host + Cloudflare Tunnel path.

## Security notes

- The FTP/MySQL/account passwords were shared during initial setup per earlier notes. Change them now; if MySQL password changes, update server `.env` simultaneously via control panel/FTP. If FTP password changes, update deployment credentials. After this deployment, `.env.deploy.local` and the temporary password helper were deleted; keep future deployment credentials only in a password manager or recreated private untracked file.
- Rotate demo account passwords and deliver new marking credentials only through the approved private channel. Rotate any exposed `APP_KEY`/session consequences as needed.
- Never commit `.env`, credentials, database dumps, SQLite files, logs or temporary deployment scripts. Review screenshots/logs for secrets before submission.
