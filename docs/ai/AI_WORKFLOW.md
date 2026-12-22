# AI workflow and bounded roles

## Selected tools

| Purpose | Tool / access route | Notes |
|---|---|---|
| Coding harness | OpenCode CLI/agent environment | Repository editing, shell verification and test execution; default workspace `/home/luqma/laravel/CMMS_S79000`. |
| Model | DeepSeek V4.1 Flash 1214 Free via OpenCode provider | Used through the harness for analysis, edits and verification; not cited as an authority for provider configuration. |
| Read-only documentation lookup | Cloudflare official documentation MCP endpoint (`https://docs.mcp.cloudflare.com/mcp`) | Public docs-only server; no Cloudflare account or token required. Evidence: `docs/ai/MCP_EVIDENCE.md`. |
| Container verification | Docker Desktop engine accessed from WSL via `docker.exe` | Used to build the image, run PostgreSQL 17 + Redis, execute migrations/seeds, run the restore drill and inspect persistence. |
| Reference documents | Issued `FE-MNA4003-S12026-2027_Student_Manual.pdf`, templates and rubric | Rules authority; AI summaries were checked against the actual files. |

Tool choice rationale: OpenCode provides repository-scoped editing and command verification while keeping shell output visible for review. The Cloudflare docs MCP is read-only and narrows infrastructure answers to current official documentation. Docker provides a reproducible PostgreSQL/Redis/app stack instead of relying on the developer's existing environment.

## Two bounded AI roles

### Role A — Read-only auditor / reviewer

- **Inputs:** issued manual/rubric/templates, repository source, migrations, tests and deployment files.
- **Allowed actions:** read files, search code, compare requirements to code/tests, inspect git state, run non-destructive checks where needed, report gaps with file references.
- **Forbidden actions:** edit application code or docs, run migrations/seeds against live data, delete volumes, change credentials, commit/push or deploy.
- **Output:** ranked gap list, evidence/retest plan, expected vs observed findings and uncertainty notes.
- **Review gate:** human owner approves which findings are in scope before Role B begins.

### Role B — Bounded implementer / verifier

- **Inputs:** owner-approved findings, repository rules (`AGENTS.md`), existing patterns and tests.
- **Allowed actions:** edit only relevant application/tests/docs/configuration files, add migrations/tests, run local builds/tests, run isolated PostgreSQL/Docker verification and backup/restore drills using synthetic data.
- **Forbidden actions:** invent new business rules, weaken permissions/constraints to pass tests, expose secrets, commit `.env` or dumps, deploy to a public host, rotate live credentials or overwrite the clean clone without owner review.
- **Output:** changed files, rationale, commands run with observed results, limitations and anything requiring the owner.
- **Review gate:** the owner inspects diffs/evidence. The AI must not claim a live deployment or test passed unless observed output is recorded.

## Review loop used

1. Extract the manual/rubric requirements and baseline repository status.
2. Run read-only audit and classify gaps (roles/lifecycle, due engine, closure/stock integrity, frontend, PostgreSQL/Docker, evidence, security/secrets).
3. Approve a focused implementation batch.
4. Change code/schema/tests/docs; build assets.
5. Verify with tests in both SQLite and PostgreSQL, then clean-environment/restore/persistence checks.
6. Record failures and corrections honestly (see decision records), including the PostgreSQL hardcoded-ID failures corrected in tests and the missing-baseline test correction.
7. Stop and list remaining external actions rather than fabricating them (currently: live Cloudflare hostname/tunnel credential, owner screenshots/recording and credential rotation; InfinityFree deployment and browser smoke check completed 22 Dec 2026).

## Reusable skill

Canonical repository skill: `.agents/skills/cmms-schedule-review/SKILL.md`.

It tells the reviewer to read the approved rules, check calendar/hours/dual OR cases, equality, timezone, missing data, baseline movement, run focused tests and wait for owner review before changes. It was referenced for the due-engine and closure changes; the applied evidence is in `tests/Feature/DueEngineTest.php` and `tests/Feature/WorkOrderLifecycleTest.php`.

## MCP configuration (read-only)

Example configuration for OpenCode-style remote MCP (do not add secrets; this endpoint requires none):

```json
{
  "mcp": {
    "cloudflare-docs": {
      "type": "remote",
      "url": "https://docs.mcp.cloudflare.com/mcp",
      "enabled": true
    }
  }
}
```

The actual `initialize`, `tools/list` and read-only tool call are recorded in `docs/ai/MCP_EVIDENCE.md`.

## Honest limitations

- The AI harness can propose and edit files, but the student/owner remains responsible for understanding the design, final approval and public deployment.
- The live public deployment to an authorised Cloudflare hostname needs an account, an authorised student hostname and a tunnel token that are not stored here; this is recorded as an external action rather than claimed complete.
- Demo passwords are not stored in tracked files; they must be supplied from an untracked `.env`/host secret store before seeding.
