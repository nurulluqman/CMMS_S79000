#!/usr/bin/env bash
set -euo pipefail

# Non-destructive restore verification into a SEPARATE EMPTY database:
#   1. record source counts and selected plan/work-order/stock values;
#   2. create a custom-format PostgreSQL backup;
#   3. mutate the source sentinel row;
#   4. drop/recreate an empty restore database and restore the backup there;
#   5. compare restored summary to the pre-mutation source summary;
#   6. confirm Laravel can read restored records, then revert the source marker.
#
# The backup is written to a temporary directory and removed on exit unless
# KEEP_BACKUP=1. No dump is committed.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DOCKER_BIN="${DOCKER_BIN:-docker}"
RESTORE_DB="${RESTORE_DB:-aab_cmms_restore_check}"
TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/aab-cmms-restore.XXXXXX")"
cleanup() {
    if [[ "${KEEP_BACKUP:-0}" != "1" ]]; then
        rm -rf "$TMP_DIR"
    fi
}
trap cleanup EXIT

psql_value() {
    local db="$1"
    local sql="$2"
    "${DOCKER_BIN}" compose exec -T postgres sh -lc \
        "psql -U \"\$POSTGRES_USER\" -d \"$db\" -tAc \"$sql\"" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//'
}

summary_sql="
SELECT
  (SELECT count(*) FROM vessels) || '|' ||
  (SELECT count(*) FROM assets) || '|' ||
  (SELECT count(*) FROM maintenance_plans) || '|' ||
  (SELECT count(*) FROM work_orders) || '|' ||
  (SELECT count(*) FROM inventory_items) || '|' ||
  (SELECT count(*) FROM stock_movements) || '|' ||
  (SELECT count(*) FROM users) || '|' ||
  (SELECT count(*) FROM work_order_status_history) || '|' ||
  (SELECT code || ':' || name || ':' || coalesce(to_char(last_done_at, 'YYYY-MM-DD'), 'NULL') || ':' || coalesce(last_meter::text, 'NULL') || ':' || coalesce(to_char(next_due_at, 'YYYY-MM-DD'), 'NULL') FROM maintenance_plans ORDER BY code LIMIT 1) || '|' ||
  (SELECT number || ':' || coalesce(to_char(actual_end, 'YYYY-MM-DD HH24:MI'), 'NULL') || ':' || coalesce(actual_hours::text, 'NULL') || ':' || coalesce(actual_meter::text, 'NULL') FROM work_orders WHERE status_id = (SELECT id FROM lookups WHERE type = 'work_order_status' AND code = 'CLOSED') ORDER BY id LIMIT 1) || '|' ||
  (SELECT sku || ':' || current_stock::text || ':' || reorder_level::text FROM inventory_items ORDER BY sku LIMIT 1) || '|' ||
  (SELECT coalesce(sum(quantity), 0)::text FROM stock_movements);
"

source_before="$(psql_value aab_cmms "$summary_sql")"
echo "Source summary before backup: $source_before"

DOCKER_BIN="$DOCKER_BIN" scripts/postgres-backup.sh "$TMP_DIR"
backup_file="$(ls "$TMP_DIR"/aab-cmms-postgres-*.dump | head -1)"

original_name="$(psql_value aab_cmms 'SELECT name FROM maintenance_plans ORDER BY id LIMIT 1;')"
if [[ -z "$original_name" ]]; then
    echo "Could not read sentinel maintenance plan; is the source database seeded?" >&2
    exit 1
fi

psql_value aab_cmms "UPDATE maintenance_plans SET name = 'RESTORE-DRILL-MUTATION' WHERE id = (SELECT id FROM maintenance_plans ORDER BY id LIMIT 1);" >/dev/null
mutated_name="$(psql_value aab_cmms 'SELECT name FROM maintenance_plans ORDER BY id LIMIT 1;')"
if [[ "$mutated_name" != "RESTORE-DRILL-MUTATION" ]]; then
    echo "Failed to mutate source sentinel row" >&2
    exit 1
fi
echo "Source sentinel mutated to: $mutated_name"

"${DOCKER_BIN}" compose exec -T -e RESTORE_DB="$RESTORE_DB" postgres sh -lc \
    'dropdb --if-exists --force -U "$POSTGRES_USER" "$RESTORE_DB" && createdb -U "$POSTGRES_USER" "$RESTORE_DB"' >/dev/null

DOCKER_BIN="$DOCKER_BIN" scripts/postgres-restore.sh "$backup_file" "$RESTORE_DB"

restored_name="$(psql_value "$RESTORE_DB" 'SELECT name FROM maintenance_plans ORDER BY id LIMIT 1;')"
restored_summary="$(psql_value "$RESTORE_DB" "$summary_sql")"

if [[ "$restored_name" != "$original_name" ]]; then
    echo "Sentinel mismatch: source before='$original_name', restored='$restored_name'" >&2
    exit 1
fi
if [[ "$restored_summary" != "$source_before" ]]; then
    echo "Summary mismatch:" >&2
    echo "  source before: $source_before" >&2
    echo "  restored:      $restored_summary" >&2
    exit 1
fi

# Confirm the restored database is readable by Laravel models using the app image.
php_code='echo json_encode(["plans" => App\Models\MaintenancePlan::count(), "sentinel" => App\Models\MaintenancePlan::orderBy("id")->value("name"), "closed_work_orders" => App\Models\WorkOrder::whereHas("status", fn ($q) => $q->where("code", "CLOSED"))->count()]);'
app_check="$("${DOCKER_BIN}" compose exec -T -e DB_DATABASE="$RESTORE_DB" app php artisan tinker --execute="$php_code" | tr -d '\r' | tail -1)"
echo "Restored Laravel read check: $app_check"
if [[ "$app_check" != *'"plans":8'* || "$app_check" != *"$original_name"* ]]; then
    echo "Restored Laravel read check failed: $app_check" >&2
    exit 1
fi

# Revert the source sentinel so the source database returns to its pre-drill value.
escaped_name="${original_name//\'/\'\'}"
psql_value aab_cmms "UPDATE maintenance_plans SET name = '$escaped_name' WHERE id = (SELECT id FROM maintenance_plans ORDER BY id LIMIT 1);" >/dev/null

echo "Restored sentinel in separate database '$RESTORE_DB': $restored_name"
echo "Restored summary matches source snapshot: $restored_summary"
echo "RESTORE_DRILL=PASS"
