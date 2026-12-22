# Restore evidence and recovery runbook

## What was verified

On **22 December 2026 (UTC)** the local Compose PostgreSQL 17 stack (disposable synthetic data only) was backed up and restored using a custom-format dump into a **separate empty PostgreSQL database**, not over the source/marking database.

- **Tools/versions:** PostgreSQL `17.12` (`postgres:17-alpine`) via Docker Compose exec; `pg_dump --format=custom --no-owner --no-privileges`; `pg_restore --clean --if-exists --no-owner --no-privileges --exit-on-error --single-transaction`; SHA-256 checksum verified.
- **Backup location:** temporary host directory outside the Compose volume; removed on script exit (`KEEP_BACKUP=1` retains it). **Dumps are never committed** because they contain synthetic records and password hashes.
- **Separate restore DB:** `aab_cmms_restore_check` (owned by the synthetic Compose DB user), dropped/recreated empty before restore.
- **Source snapshot summary before backup:**
  `1|10|8|6|6|6|3|21|PM-CAL-01:Main crane monthly inspection:2026-11-17:NULL:2026-12-17|WO-DEMO-001:2026-12-22 09:30:2.50:NULL|SP-001:120.00:50.00|259.00`
  (vessels|assets|plans|work_orders|inventory|stock_movements|users|status_history|selected plan baseline/name|selected closed WO actuals|selected item stock|sum of signed movements).
- **Mutation test:** source sentinel plan name was changed to `RESTORE-DRILL-MUTATION` after backup; the separate restored DB still had `Main crane monthly inspection`, proving the backup was restored rather than reusing source current state.
- **Comparison:** restored summary matched source-before summary exactly. Checksum `4702ef2c109444550155305c4e32004153771b4973143ab559fdb31af4097169` verified `OK`.
- **Laravel read check:** app container against restored DB returned `{"plans":8,"sentinel":"Main crane monthly inspection","closed_work_orders":4}`.
- **Representative restored app check:** one-off app container pointed at `DB_DATABASE=aab_cmms_restore_check` on loopback port 8081: `GET /login` 200, `GET /up` 200, `POST /login` (synthetic Chief credentials) 302 → `/dashboard`, `GET /dashboard` 200. Container removed.
- **Script:** `scripts/verify-restore.sh` exits `RESTORE_DRILL=PASS`. Source sentinel was reverted to its original value after the drill.
- **Failure corrected during verification:** the first separate-restore script run hit `PHP Parse error: unexpected T_NS_SEPARATOR` because namespace backslashes in the inline tinker code were over-escaped. Source sentinel was restored, payload quoting was corrected, and the rerun passed. Retained as honest evidence of verifying AI-generated scripts instead of assuming success.

Full log: `docs/testing/TEST_RUN_2026-12-22.md` §5. Also see `docs/deployment/CLOUDFLARE_DEPLOYMENT.md` §5.

## Recovery commands

```bash
# 1. Backup running Compose source (outside volume; protect file)
scripts/postgres-backup.sh /secure/external/path

# 2. On an existing postgres service, create empty target database
docker compose exec -T postgres sh -lc \
  'dropdb --if-exists --force -U "$POSTGRES_USER" aab_cmms_restore_check && createdb -U "$POSTGRES_USER" aab_cmms_restore_check'

# 3. Restore (checksum verified if .sha256 exists)
scripts/postgres-restore.sh /secure/external/path/aab-cmms-postgres-<timestamp>.dump aab_cmms_restore_check

# 4. Verify counts/selected values against source snapshot and run app read/login
#    (or rerun the non-destructive automated drill):
scripts/verify-restore.sh
```

For a **fresh host disaster recovery**:

1. Install Docker/Compose and reviewed source release; configure untracked `.env` with new strong secrets and same DB name/user; do not restore secrets from the dump.
2. Start only PostgreSQL/Redis (`docker compose up -d postgres redis`), create the target database if needed, restore the custom-format dump with `pg_restore --no-owner --no-privileges`.
3. Run migrations only if the dump is from an older release; for same release verify schema already present.
4. Start `migrate`/`app`/`queue`/`scheduler`; confirm health, login and role actions; inspect closed work-order actual fields, plan baseline, stock movement/balance and audit/history records.
5. Keep the restore copy outside the original database volume; document location, backup creation time and restore result without publishing secrets.

## Limits

- `pg_dump` backs up one database, not cluster-wide roles, extensions or host-level secrets; the target environment recreates roles/credentials separately (Compose creates DB/user from env on first start; restore uses `--no-owner --no-privileges`).
- Redis contains cache/session/queue data; the authoritative business records are in PostgreSQL. After restore, users may need to log in again; run queue workers and check pending jobs if any.
- The verified restore was performed on synthetic local Docker data. The same procedure must be applied to the owner's approved production host with real secret handling; do not restore over a live marking database.
- Existing InfinityFree MySQL backup/restore remains a separate InfinityFree hosting procedure (see `INFINITYFREE.md`); it is not the PostgreSQL restore evidence.
