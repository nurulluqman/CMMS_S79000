#!/usr/bin/env bash
set -euo pipefail

# Restore a PostgreSQL custom-format backup into a running Compose postgres
# service. The target database/user must already exist (the postgres container
# creates POSTGRES_DB/POSTGRES_USER on first start).
#
# Usage:
#   scripts/postgres-restore.sh path/to/backup.dump [target-database]
#
# Without [target-database], restores over POSTGRES_DB. To restore into a
# separate empty database, create it first and pass its name.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DOCKER_BIN="${DOCKER_BIN:-docker}"
BACKUP_FILE="${1:?Usage: scripts/postgres-restore.sh path/to/backup.dump [target-database]}"
TARGET_DB="${2:-}"

if [[ ! -f "$BACKUP_FILE" ]]; then
    echo "Backup file not found: $BACKUP_FILE" >&2
    exit 1
fi

if [[ -f "${BACKUP_FILE}.sha256" ]]; then
    sha256sum -c "${BACKUP_FILE}.sha256"
fi

"${DOCKER_BIN}" compose exec -T -e RESTORE_DB="$TARGET_DB" postgres sh -lc \
    'pg_restore -U "$POSTGRES_USER" -d "${RESTORE_DB:-$POSTGRES_DB}" --clean --if-exists --no-owner --no-privileges --exit-on-error --single-transaction' \
    < "$BACKUP_FILE"

echo "Restore completed from: $BACKUP_FILE into database: ${TARGET_DB:-$POSTGRES_DB (POSTGRES_DB)}"
