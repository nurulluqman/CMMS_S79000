#!/usr/bin/env bash
set -euo pipefail

# Create a compressed PostgreSQL custom-format backup from the running
# Compose postgres service. Never commit the resulting dump: it contains
# application records and password hashes.
#
# Usage: scripts/postgres-backup.sh [output-directory]
# Docker override (for example Docker Desktop from WSL):
#   DOCKER_BIN="/mnt/c/Program Files/Docker/Docker/resources/bin/docker.exe" scripts/postgres-backup.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DOCKER_BIN="${DOCKER_BIN:-docker}"
BACKUP_DIR="${1:-backups}"
mkdir -p "$BACKUP_DIR"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_file="${BACKUP_DIR}/aab-cmms-postgres-${timestamp}.dump"

"${DOCKER_BIN}" compose exec -T postgres sh -lc \
    'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges' \
    > "$backup_file"

sha256sum "$backup_file" > "${backup_file}.sha256"

echo "Backup written: $backup_file"
echo "Checksum: $(cat "${backup_file}.sha256")"
