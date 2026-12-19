# 24/7 Public Deployment (VPS + Docker)

This guide runs the CMMS on an always-on Linux VPS so the public link stays available even when the development laptop is switched off. It does **not** use `php artisan serve` or a Cloudflare Quick Tunnel.

## Architecture

```text
Internet (HTTPS :443)
        |
        v
app container: FrankenPHP (PHP 8.4) + Caddy (automatic HTTPS via Let's Encrypt)
        |-- migrate  (one-shot: php artisan migrate --force)
        |-- queue    (php artisan queue:work)
        |-- scheduler (php artisan schedule:work)
        |
        +--> mysql container (MySQL 8.4, persistent volume)
        +--> redis container (Redis 7, persistent volume)
        +--> storage_public volume (work-order attachments)
        +--> caddy_data / caddy_config volumes (TLS certificates/config)
```

All containers use `restart: unless-stopped`; the VPS boots Docker and the stack automatically after a reboot.

---

## 1. Requirements

| Item | Minimum |
|---|---|
| VPS | Ubuntu 24.04 LTS, 2 GB RAM, 1–2 vCPU, 20 GB SSD |
| Network | Public IPv4, TCP 80 and 443 reachable (plus UDP 443 for HTTP/3) |
| Domain | A domain or subdomain, e.g. `cmms.yourdomain.com` |
| Software | Docker Engine + Docker Compose v2 on the VPS |

Recommended VPS region: Singapore (close to Malaysia). Any provider works (DigitalOcean, Hetzner, Vultr, Linode, AWS Lightsail, local provider).

> **No domain yet?** For a quick test, use a wildcard DNS service that points at your VPS IP: `APP_URL=https://cmms.<YOUR_VPS_IP>.nip.io` (for example `https://cmms.203.0.113.10.nip.io`). Caddy will request a Let's Encrypt certificate for it. A real domain is recommended for long-term use.

### DNS

Create an `A` record pointing your domain to the VPS IPv4 address:

```text
cmms.yourdomain.com  ->  <VPS_IP>
```

Keep Cloudflare DNS **DNS only** (grey cloud) for this setup. Caddy issues and renews its own certificate; proxying through Cloudflare is optional and requires extra Caddy/Cloudflare TLS configuration.

---

## 2. Prepare the VPS

```bash
# SSH into the VPS
ssh root@<VPS_IP>

# Install Docker Engine and the Compose plugin
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker

# Verify
docker compose version
```

Open ports `80/tcp`, `443/tcp` and `443/udp` in your VPS provider firewall and in UFW if it is enabled:

```bash
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
```

Do **not** expose MySQL (3306) or Redis (6379); the Compose stack keeps them on an internal network.

---

## 3. Clone the repository

The repository is private; use a GitHub deploy key or an access token.

```bash
mkdir -p /opt/aab-cmms
git clone https://github.com/nurulluqman/CMMS_S79000.git /opt/aab-cmms
cd /opt/aab-cmms
```

For SSH (deploy key):

```bash
git clone git@github.com:nurulluqman/CMMS_S79000.git /opt/aab-cmms
```

---

## 4. Configure environment

```bash
cp .env.production.example .env
nano .env
```

Set these values:

| Variable | What to set |
|---|---|
| `APP_URL` | `https://cmms.yourdomain.com` (no trailing slash) |
| `APP_KEY` | Generated in the next step |
| `DB_PASSWORD` | Long random password, e.g. output of `openssl rand -hex 24` |
| `DB_ROOT_PASSWORD` | Different long random password |
| `REDIS_PASSWORD` | Different long random password |
| `MAIL_*` | Real SMTP credentials if password-reset emails should be delivered |
| `TRUSTED_PROXIES` | Leave empty; set only if you put a proxy in front of Caddy |

Generate strong secrets:

```bash
openssl rand -hex 24
openssl rand -hex 24
openssl rand -hex 24
```

Build the image once and generate `APP_KEY`:

```bash
docker compose build app
docker compose run --rm --no-deps app php artisan key:generate --show
```

Copy the printed `base64:...` value into `APP_KEY=` in `.env`.

---

## 5. Start the stack

```bash
docker compose up -d --build
```

Compose starts MySQL and Redis, waits until they are healthy, runs migrations, then starts the app, queue worker and scheduler. Caddy inside the app container requests an HTTPS certificate for the domain in `APP_URL`.

Check status and logs:

```bash
docker compose ps
docker compose logs -f app
```

Wait until `app` is healthy and the certificate is issued (can take 30–90 seconds on first boot).

### Seed demo data (first deployment only)

The database is empty until seeded. For the demo link, run once:

```bash
docker compose exec app php artisan db:seed --force
```

This creates the demo accounts (`admin@aab.test` / `Admin@12345`, `user@aab.test` / `User@12345`, etc.), demo assets and demo work orders.

> For a real production system, do not keep the demo accounts. Change all passwords immediately, remove accounts you do not need, and use your own data.

---

## 6. Verify

From your laptop or the VPS:

```bash
curl -I https://cmms.yourdomain.com/login
curl -I https://cmms.yourdomain.com/up
```

Both should return HTTP 200. Then open:

```text
https://cmms.yourdomain.com/login
```

The site now runs on the VPS and stays available when your laptop is off.

---

## 7. Deploy updates

```bash
cd /opt/aab-cmms
git pull --ff-only
docker compose up -d --build
docker compose ps
```

Compose rebuilds the image, reruns the one-shot `migrate` service, and restarts the app, queue and scheduler with the new code. MySQL, Redis, uploaded files and TLS certificates are kept in named volumes.

Useful commands:

```bash
docker compose logs -f app          # web/app logs
docker compose logs -f queue        # queue worker logs
docker compose logs -f scheduler    # scheduler logs
docker compose exec app php artisan about
docker compose exec app php artisan optimize:clear
docker compose restart app queue scheduler
```

---

## 8. Backups

Database backup:

```bash
cd /opt/aab-cmms
docker compose exec -T mysql sh -c \
  'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers "$MYSQL_DATABASE"' \
  > "backup-$(date +%Y%m%d-%H%M%S).sql"
```

Uploaded files backup:

```bash
docker run --rm \
  -v aab-cmms_storage_public:/data:ro \
  -v "$PWD":/backup \
  alpine tar czf "/backup/storage-$(date +%Y%m%d-%H%M%S).tar.gz" -C /data .
```

Store backups off the VPS and schedule them with cron. The important persistent volumes are `aab-cmms_mysql_data`, `aab-cmms_storage_public`, `aab-cmms_caddy_data` and `aab-cmms_caddy_config`.

---

## 9. Security checklist before sharing the link widely

- [ ] `APP_ENV=production` and `APP_DEBUG=false` (defaults in `.env.production.example`)
- [ ] HTTPS works; `APP_URL` starts with `https://`
- [ ] Change all demo passwords; disable or delete unused demo accounts
- [ ] Configure real SMTP for password resets
- [ ] `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `REDIS_PASSWORD`, `APP_KEY` are unique and secret
- [ ] Only ports 80/443 are public; 3306 and 6379 are not published
- [ ] Backups are scheduled and stored off-server
- [ ] Keep the VPS and Docker image updated (`docker compose build --pull app` on redeploy)
- [ ] Keep this document's `.env.production.example` free of real secrets (never commit `.env`)

---

## 10. Troubleshooting

### Certificate not issued

- Confirm the domain's `A` record points to the VPS public IP.
- Confirm ports 80 and 443 are open at the provider firewall and UFW.
- If Cloudflare proxy (orange cloud) is enabled, switch it to DNS only (grey cloud) while Caddy issues the certificate, or configure a Cloudflare Origin Certificate separately.
- Check logs: `docker compose logs app`.

### Login redirects back to login / session does not persist

- Make sure you are using `https://` (not the raw IP over HTTP). `SESSION_SECURE_COOKIE=true` means cookies are only sent over HTTPS.
- Confirm `APP_URL` matches the URL in the browser exactly (no trailing slash).

### Upload larger than 2 MB fails

- The container's PHP config is `docker/php/cmms.ini` (uploads up to 12 MB, POST up to 16 MB). Rebuild after changing it: `docker compose up -d --build`.
- Also check any CDN/proxy request-body limit if you add Cloudflare proxy later.

### Rebuild after changing `.env`

```bash
docker compose up -d --force-recreate
```

### Reset demo database (destroys data)

```bash
docker compose exec app php artisan migrate:fresh --seed --force
```
