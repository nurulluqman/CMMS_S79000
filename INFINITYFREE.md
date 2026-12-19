# InfinityFree Shared Hosting Deployment

The live public demo is hosted on **InfinityFree** free shared hosting:

- **URL:** <https://cmms-s79000.infinityfree.me/login>
- **Web root:** `htdocs`
- **PHP:** 8.4 (LiteSpeed)
- **Database:** MySQL 8 at `sql310.infinityfree.com` (database name `if0_43737286_CMMS_S79000`)

The site runs on InfinityFree's servers, so the public link stays online when the development laptop is off. No `php artisan serve`, Cloudflare tunnel, or local process is needed.

> Credentials (FTP password, MySQL password, `APP_KEY`) are **not** stored in this repository. Keep them in the hosting control panel and in the server-side `.env` only.

---

## How this deployment is structured

```text
htdocs/
├── .htaccess              # rewrites / -> /public/ and /storage/* -> storage/app/public/*
├── .env                   # production config (private)
├── app/
├── bootstrap/
├── config/
├── database/              # migrations only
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

- InfinityFree fixes the web root to `htdocs`; the rewrite sends every request through `public/` so `.env`, `vendor/`, `storage/logs/`, and source files stay private.
- InfinityFree does not support symlinks, so `public/storage` is not used. The rewrite serves `/storage/...` directly from `storage/app/public/...`.
- No SSH, Composer, Node, cron, queue worker, or Redis on the free plan. Dependencies and frontend assets are built locally and uploaded ready to run.
- Runtime settings: `SESSION_DRIVER=file`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync`, `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`.
- HTTPS is terminated by InfinityFree with `HTTPS=on` visible to PHP, so `TRUSTED_PROXIES` is left empty.

---

## First deployment (already completed)

1. Created the InfinityFree hosting account and MySQL database.
2. Built a production package locally:
   - `composer install --no-dev --prefer-dist` (avoids dev packages and keeps `vendor/composer/autoload_classmap.php` under 1 MB)
   - `npm run build` for `public/build`
   - excluded `node_modules`, tests, SQLite database, and `public/storage`
3. Generated the MySQL schema and demo data from the Laravel migrations + seeders, then imported it into the InfinityFree database using a temporary one-time PHP script (deleted afterwards).
4. Uploaded the package via FTP to `htdocs`, alongside the production `.env` and root `.htaccess`.
5. Removed temporary deployment scripts and verified:
   - `/login`, `/up`, `/dashboard`, assets, work orders, PM plans, inventory, reports, settings, exports
   - admin and technician logins
   - attachment upload to `/storage/...` and delete
   - `/.env`, `/composer.json`, `/vendor/autoload.php`, `/artisan` return 404

---

## Deploying future changes

There is no Git auto-deploy on the free plan. Changes made in the repository must be uploaded again.

### 1. Build locally

From the project root (or a staging copy):

```bash
npm run build
composer install --no-dev --prefer-dist --no-interaction
```

Do not upload `node_modules`, `tests`, `database/database.sqlite`, `.env` from local development, or `public/storage`.

### 2. Upload changed files

Use an FTP client (FileZilla, or `curl`/`lftp`) with the FTP host and username shown in the InfinityFree control panel, port `21`.

- Upload application changes into `/htdocs`.
- Upload rebuilt frontend files into `/htdocs/public/build/`.
- Upload production `vendor/` only when `composer.lock` changes.
- Keep the server-side `/htdocs/.env` and `/htdocs/.htaccess` intact.

For larger updates, zip the prepared package, upload the zip, extract it with a temporary token-protected PHP script, then **delete both the archive and the script immediately**. Do not leave extraction scripts on the server.

### 3. Database changes

If migrations change the schema:

1. Run new migrations locally against a MySQL 8 database (or generate the SQL from the migration).
2. Export only the new schema/data changes from phpMyAdmin or `mysqldump --no-data`/inserts as appropriate.
3. Import through **phpMyAdmin** in the InfinityFree control panel (remote MySQL is blocked on the free plan).
4. Avoid re-importing the full demo dump over live data unless you intend to reset the demo.

### 4. Verify after every deploy

- <https://cmms-s79000.infinityfree.me/login>
- <https://cmms-s79000.infinityfree.me/up>
- Sign in as Admin and Technician; open Dashboard, Assets, Work Orders, PM Plans, Inventory, Reports.
- Upload and delete a work-order attachment.
- Confirm these return 404: `/.env`, `/composer.json`, `/vendor/autoload.php`, `/artisan`.

---

## Backups

No automatic backups are included on the free plan.

- **Database:** phpMyAdmin → select `if0_43737286_CMMS_S79000` → Export → SQL.
- **Uploaded files:** download `/htdocs/storage/app/public/` via FTP.
- **Configuration:** keep a private copy of the server `.env` (never commit it).

---

## Free-plan limits to know

- No SSH, Composer, cron, queue workers, Redis, or symlinks.
- Daily hit limit (about 50,000) and CPU/inode limits.
- Accounts with no visitors for 30 days may be deactivated; log in to the InfinityFree dashboard to reactivate.
- Free hosting has no uptime SLA; for a guaranteed production SLA, move to the Docker/VPS setup in [DEPLOYMENT.md](DEPLOYMENT.md).
- PHP upload limit is 20 MB on the server; the app itself limits attachments to 10 MB.

---

## Security notes

- The FTP/MySQL/account passwords were shared during initial setup. Change them after confirming the site works.
- If the **MySQL password** is changed, update `DB_PASSWORD` in `/htdocs/.env` at the same time via FTP/File Manager.
- If the **FTP password** is changed, update the FTP client/credentials used for future deployments.
- Never commit `.env`, credentials, database dumps, or temporary deployment scripts to Git.
