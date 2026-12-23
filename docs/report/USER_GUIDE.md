# MAN Shipyard CMMS — user and administrator guide

This guide is written for the three application roles and for a marker/owner setting up or demonstrating the synthetic MV MAN Cendekia system. All records are synthetic demonstration data.

## 1. Signing in

Open the login page for the environment you are using:

- **Live demo (click to open):** [MAN Shipyard CMMS — sign in](https://cmms-s79000.infinityfree.me/login) — preserved; Level 4 deployed and browser-verified 22 Dec 2026; MAN display rebrand + display-only migration deployed 23 Dec 2026.
- Local Docker/PostgreSQL origin: [http://127.0.0.1:8080/login](http://127.0.0.1:8080/login)

Synthetic accounts (the login page also lists these as click-to-fill email buttons). Display branding is MAN Shipyard CMMS / MV MAN Cendekia; `@aab.test` emails and AAB identifier codes are legacy synthetic identifiers retained for compatibility:

| Email | Role | What happens after login |
|---|---|---|
| `admin@aab.test` | Chief Engineer | Dashboard with full management/lifecycle/report access |
| `user@aab.test` | Technician | Work orders scoped to assigned/supervised jobs |
| `viewer@aab.test` | Viewer | Read-only dashboard/reports/requests |

Passwords are supplied privately through the approved channel. The login screen lists demo emails/roles but does not display or auto-fill passwords. If login fails, check the email and the password provided privately, and that the environment's `.env` values and database were seeded appropriately.

## 2. Navigation and common screen elements

- **Dashboard:** totals/cards for open work orders, due/overdue/incomplete plans, work-order status visibility and quick links. (The sign-in screen also shows click-to-fill demo email buttons for the three roles.)
- **Assets:** vessel equipment register with synthetic codes (`AST-001` … `AST-010`), criticality and current running-hour meter where applicable. Record new cumulative readings from the asset screen.
- **Maintenance Plans (PM Plans):** schedule list showing frequency type (calendar, running-hour, dual), due status (`Not due`, `Due`, `Overdue`, `Incomplete`), due reason/warnings and actions.
- **Work Orders:** list with filters/status, assigned technician and links to details. The detail page contains tasks, labour, parts and lifecycle actions.
- **Maintenance Requests:** requests/reported defects; Chief Engineer can approve (creates an **Open** work order) or reject.
- **Inventory:** spare items, stock balances, low-stock indicator and receipt/issue movements.
- **Reports:** authorised users can view due/status/stock/audit summaries and export CSV files.
- **Settings (Chief Engineer):** users, roles/permissions, departments/locations/lookups and master data.

**Reading the interface:** identifiers such as work-order/request numbers, asset codes, PM plan codes, SKUs and employee numbers appear as coloured monospace badges (teal for work orders, blue for assets/requests, violet for plans, amber for inventory/master data). Table row actions are labelled buttons rather than unlabelled icons: blue **View**/**Download**, amber **Edit**, teal primary actions such as **Generate**/**Approve**, and red destructive actions such as **Delete**/**Reject**/**Deactivate**. Headings, labels, inputs and table headers use darker text and clearer borders; stat-card values and progress bars use colour to distinguish status/attention.

On a phone/tablet the layout is usable; forms should be operated with labelled controls and visible validation messages. Use the browser refresh on an expired page to obtain a fresh login session/CSRF token.

## 3. Checking due rules on Maintenance Plans

Open **Maintenance Plans** and review the due column/warnings, or open a plan to edit/view its baseline fields.

1. **Calendar plan:** baseline **Last done date** + interval in days/weeks/months/years. If today equals the due date, status is **Due**; if today is after, **Overdue**.
2. **Running-hour plan:** baseline **Last done meter** + **Interval hours** gives the threshold. Compare with the asset's latest **Current meter**. Equal to threshold is **Due**; above is **Overdue**. No current meter gives an **Incomplete** warning; it is not treated as zero.
3. **Dual plan:** it becomes **Due** when **the date OR the hours** reaches its threshold. Read the due reason; both triggers reaching threshold still count the plan once.
4. **Creating/editing an active plan:** complete the baseline fields relevant to its frequency. A calendar plan needs a completion date baseline; a running-hour plan needs a meter baseline and hours interval; a dual plan needs both applicable baselines and both intervals. Missing baseline fields are rejected with field errors.
5. **Dates/timezone:** business dates use `Asia/Kuala_Lumpur` (UTC+8). Enter actual completion/completion readings in local business terms as requested by the form.

> Opening, generating, starting or submitting a work order **does not** change a plan baseline. Baselines only move on Chief Engineer closure from the work order's actual completion date and actual meter/hours.

## 4. Demonstrating the full work-order lifecycle (about 6 minutes)

Use a seeded **Open** order such as `WO-DEMO-001` or generate one from a plan.

1. **Sign in as Chief Engineer (`admin@aab.test`).**
   - Open **Work Orders** and select an Open order.
   - Optionally assign a Technician and review the plan baseline/next due before starting.
2. **Start work:** press **Start work**. Status changes **Open → In progress** and actual start is recorded.
3. **Sign in as Technician (`user@aab.test`) in a second browser/incognito window.**
   - Open the assigned job.
   - Tick/complete tasks, record labour (trade, hours, rate, date) and issue a spare part from available stock if needed.
   - Try issuing more than stock: an error appears and stock/movement/part records stay unchanged.
   - In the completion section enter **Actual completion date/time**, **Actual hours**, **Completion notes** (and **Actual meter/hours** when the plan requires a meter reading), then press **Submit for closure**.
   - Validate the transition: **In progress → Submitted**. The plan baseline must still show its old date/meter.
4. **Return for correction (optional but good to demonstrate):**
   - As Chief Engineer, enter a required **Return reason** and choose **Return to In progress**.
   - Status goes **Submitted → In progress**; the earlier submission/history is preserved.
   - As Technician, complete/correct the evidence and submit again.
5. **Close as Chief Engineer:**
   - Sign in as Chief Engineer, open the Submitted job and review actual fields.
   - Press **Close work order**. Status goes **Submitted → Closed**.
   - Check the linked plan: its last-done date/meter now equals the work order's **actual completion date/actual meter**, and next due/threshold recalculated from that actual value.
   - Pressing close again (e.g. repeated request/reload) must not move the baseline a second time.
6. **Role denial checks (server enforced):**
   - As Technician, attempt to close a Submitted order or use browser devtools to POST the close request; server returns forbidden (403) and state/baseline stay unchanged.
   - As Viewer, open the read-only list/detail; attempts to change a work order through a direct URL/request return forbidden and records are unchanged.

## 5. Creating or editing work orders and plans

### Work order creation
- **Work Orders → Create new work order:** choose title/description, asset, optional maintenance plan, type, priority, assignee and supervisor. The order starts as **Open**.
- If a maintenance plan already has an active order (Open, In progress or Submitted), creating/generating another is blocked; close or finish the active order first.
- From a plan, **Generate work order** uses the plan's asset and stores its **plan reference**; normal creation starts Open and does not modify baseline.

### Plan creation/edit
- Choose asset, code, name, frequency type (`calendar`, `meter`, `dual`), interval value/unit (days/weeks/months/years) and for meter/dual the running-hour interval.
- Complete applicable baseline fields (`last_done_at`, `last_meter`). Use source label e.g. `Synthetic teaching interval`; do not claim manufacturer/class approval.
- If validation fails, read the field messages (e.g. missing baseline, invalid interval) and correct them.

## 6. Spares and inventory

- **Inventory:** review SKU/item names/units/current stock/reorder level. Low-stock items are highlighted.
- **Receipt:** add stock with a receipt movement (positive signed quantity) and reference/notes.
- **Issue to work order:** on a work order's parts section choose an item and quantity. Valid issues deduct stock once and create a signed negative `issue` movement linked to the work order and a part line.
- **Insufficient stock:** rejected as a whole; no partial stock deduction, part line or movement is saved. Retry with a valid available quantity.
- **Meter readings:** on the asset, record a reading greater than/equal to the latest cumulative reading. A lower value is rejected with a validation error; do not silently adjust or overwrite. (Meter replacement/rollover correction requires a separately approved workflow and is outside current scope.)

## 7. Viewer read-only use

Viewer can browse allowed screens and reports without changing data:

- Dashboard, assets list/detail, work orders list/detail, maintenance plans list, inventory list, maintenance requests and reports.
- Create/edit/delete/submit/close/approve controls are not shown where inappropriate; direct requests are also rejected by server checks.
- If a button returns forbidden/redirect, this is intended access control, not a browser fault.

## 8. Reports, exports and audit

- Open **Reports** for due/status/stock summaries; use CSV export where offered to download the filtered view for evidence/recording.
- Reconciliation example: the dashboard Due/Overdue counts should match the plan list scope and report totals for the same synthetic data; a dual plan counts once.
- Open **Activity/Audit log** (Chief Engineer) to review attributable actions; work-order detail also shows status history including return reasons and closure actuals.

## 9. Administrator setup and recovery (owner/marker)

### First local Docker start
```bash
cp .env.production.example .env
chmod 600 .env
# fill APP_KEY, DB_PASSWORD, REDIS_PASSWORD, DEMO_*_PASSWORD and APP_URL
docker compose config --quiet
docker compose up --build -d
docker compose exec -T app php artisan db:seed --force
curl -fsS http://127.0.0.1:8080/up
```
Seeding creates exactly 1 vessel, 10 assets, 8 plans (3 calendar, 3 running-hour, 2 dual), 6 work orders (all four statuses), 6 inventory items and 3 users/roles. Never run destructive `migrate:fresh` or restore commands against a live/marking database.

### Backup/restore and checks
- Backup: `scripts/postgres-backup.sh /secure/path/outside/volume` (sensitive dump; never commit).
- Verified drill: `scripts/verify-restore.sh` restores to a separate empty database, compares summary values, verifies app read, and prints `RESTORE_DRILL=PASS`.
- Deployment details: `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`; restore detail: `docs/deployment/RESTORE_EVIDENCE.md`.

### Common troubleshooting

| Symptom | Checks |
|---|---|
| Login fails | Correct environment/database seeded? Use private password; check session cookie/HTTPS config for that host; never paste secrets into logs. |
| Form returns 419/CSRF | Refresh page and retry; session expired or cookie domain/scheme mismatch. |
| 403 on a button/direct URL | Expected role/ownership rule; verify signed-in role and record assignment. |
| Due looks wrong | Check frequency type, baseline values, current asset meter, timezone KL, equality boundary and that plan is active; run `DueEngineTest`. |
| Cannot create work order for plan | An active (Open/In progress/Submitted) order already exists; complete/close it first. |
| Spare issue fails | Quantity exceeds available stock or item inactive; no partial update occurred. Retry valid amount. |
| Meter reading rejected | Reading below latest cumulative reading; no automatic decrease/correction is allowed. |
| App not reachable in Docker | `docker compose ps`, health checks (`127.0.0.1:8080/up`), logs `docker compose logs --tail=80 app postgres migrate`; check `.env` secrets. |
| Public link unreachable | Check InfinityFree control panel/status and re-test in a browser/second network. Plain curl/fetch tools can hit InfinityFree's JavaScript challenge/TLS filtering even while a real browser works; preserve source/backup and report accurately rather than claiming fake availability. |
