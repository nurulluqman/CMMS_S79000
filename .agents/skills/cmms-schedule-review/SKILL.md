---
name: cmms-schedule-review
description: Review maintenance due logic after schedule, plan, meter or closure changes in the AAB Shipyard CMMS.
---

# CMMS schedule review

Use this skill whenever a change touches `MaintenancePlan`, `WorkOrder` closure, meter readings, plan form baselines, dashboard due counts or report due filters.

1. **Read the approved rules first.** Use `AGENTS.md`, `docs/requirements/REQUIREMENTS.md` and the manual sections for due calculation, lifecycle and closure. Do not invent new interval rules.
2. **Identify the three trigger cases:**
   - calendar only: baseline completion date + interval days;
   - running-hour only: baseline meter + interval hours compared with the asset current meter;
   - dual: due if **either** trigger is due (`OR`), never require both; explain which trigger fired.
3. **Check equality and timezone boundaries:** `due_date == today` and `current_hours == threshold` are **Due**, not overdue. Use `Asia/Kuala_Lumpur`; fixed test dates must be set with `Carbon::setTestNow` or passed explicitly.
4. **Check missing data:** missing `last_done_at` / `last_meter` must make an active plan invalid to create or activate; never substitute zero. Missing asset `current_meter` must show an **Incomplete** hours warning while preserving a due/overdue calendar result.
5. **Check baseline movement:** plan generation, open, start, submit and return must leave `last_done_at`, `last_meter` and `next_due_at` unchanged. Only Chief Engineer closure updates baselines from actual completion date and actual meter/hours, atomically with status history. Repeat closure must not advance baselines twice.
6. **Run the focused evidence:** inspect `app/Models/MaintenancePlan.php`, closure in `app/Http/Controllers/WorkOrderController.php` and tests in `tests/Feature/DueEngineTest.php`, `tests/Feature/WorkOrderLifecycleTest.php`, `tests/Feature/Level4AlignmentTest.php`. Run the relevant `php artisan test --filter=...` on SQLite and, when available, PostgreSQL.
7. **Report expected and observed behaviour** for calendar, hours and dual cases, including any test failure and the exact fix proposed.
8. **Wait for owner review** before changing scope, schema, deployment or live data.

## Report format

- Changed files and rule affected
- Boundary cases checked (before / equal / after)
- Missing-data and dual-OR observations
- Baseline movement checks (submit vs close vs repeat-close)
- Tests run with results
- Remaining limitations or risk
