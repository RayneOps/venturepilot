# VenturePilot AI — Phase 1 Alpha Verification Report

**Audit date:** 2026-10-25
**Commit audited:** `6f15a08` (branch `master`), working tree clean except untracked `package-lock.json`
**Method:** Static code review of every relevant file, dependency-install attempts, actual command execution (TypeScript, build, lint, Python syntax/import, test runners), and a real attempt to run the application end-to-end locally. No functionality is reported as working unless it was either executed and observed, or the exact code path was read and traced. Agent system prompts and documentation claims (including the project's own `README.md` and `docs/IMPLEMENTATION_STATUS.md`) were treated as claims to verify, not as evidence.

**Changes made during this audit** (per instructions, only what was needed to run the audit itself, documented here rather than silently fixed): ran `pnpm install` inside `apps/web` to repair a stale `node_modules/web` symlink left over from the repo's previous location on disk, which is why `apps/web/pnpm-lock.yaml` and `apps/web/pnpm-workspace.yaml` now appear as new, untracked files — this is the exact install command the README already documents, run for the first time. A temporary `apps/web/.env.local` with placeholder (non-functional) Supabase values and a temporary `services/api/requirements_nopins.txt` were created solely to get the production build and a dependency-install dry run to complete; both were deleted after use and are not present in the working tree. An incidental cosmetic rewrite of `apps/web/tsconfig.json` (Next.js auto-formats this file on build) was reverted. No application code was modified.

---

## 1. Executive Summary

VenturePilot AI is a Next.js + FastAPI + PostgreSQL monorepo with a well-designed **data model and architecture on paper**, but the **application does not run end-to-end today**, and several core user-facing features that appear complete in the UI are backed by hardcoded mock data with no connection to the real backend.

Three independent, compounding failures block the core user journey (register → onboard → create task → agent executes → deliverable shown):

1. **The FastAPI backend cannot start.** `schemas/agents.py` declares a Pydantic model field literally named `model_config`, which collides with a reserved Pydantic v2 attribute. Importing `main.py` raises `PydanticUserError` immediately — this is a code bug, not an environment artifact, and is reproducible with any Pydantic 2.x version.
2. **Even if the backend started, task creation never reaches the worker.** No code anywhere in the repository inserts a row into `job_queue`. The worker's claim loop, retry logic, and stall recovery are all correctly built — against a table nothing ever writes to.
3. **Even if a task did reach the worker, 11 of the 12 specialist agents crash immediately.** `specialists.py` calls `build_agent_graph()` with the wrong arguments, and separately calls `.ainvoke()` on an object that is never compiled into a runnable graph. Three of the eleven don't even get that far — a role-name mismatch between the agent catalog and the prompt dictionary makes them fail with "Unknown agent role" first. Only the Chief of Staff agent can execute, and it does so by bypassing all of the orchestration machinery (tools, memory, budget checks) with a single raw LLM call.

On the frontend, the picture is more deceptive than "incomplete": real, correctly-written TanStack Query hooks exist for tasks, approvals, documents, meetings, chat, and agents — but **no page component actually uses them.** Every dashboard page renders a hardcoded `MOCK_*` array instead. A user clicking through the app today will see a fully populated, plausible-looking product with tasks, approvals, and team members — none of it is real, and none of it is ever written to the database.

Security review found a **P0 cross-tenant data access vulnerability**: four of six API routers (`tasks`, `agents`, `approvals`, `documents`) accept `org_id` as a client-supplied query parameter with no verification that the authenticated user is actually a member of that organization. Any authenticated user can read or write another organization's tasks, approvals, and documents by changing one query parameter. Row-level security, which could have been a defense-in-depth backstop here, is not a backstop at all: the backend connects to Postgres as the superuser via a direct driver, which bypasses RLS entirely regardless of which policies exist.

Of the thirteen "original scope" items audited in §7 (LiveKit, Mem0, document RAG, agent collaboration, multi-provider models, scheduling, notifications, usage tracking, etc.), **none are fully functional**. All are either entirely absent, or have a real database schema with zero service-layer code that ever populates it.

No automated tests of any kind exist in this repository — `tests/agent-evaluations`, `tests/e2e`, `tests/integration`, and `tests/security` are empty directories, and there are zero `test_*.py` or `*.test.*` files anywhere, including in the backend and worker.

**Bottom line: this is a scaffold with a strong schema and a partially-working auth/UI shell, not a working alpha.** Nothing in this report should be read as "almost done" — the three blockers above are each independently fatal to the core journey, and fixing all three is necessary before any of the twelve agents' claimed capabilities can be evaluated at all.

---

## 2. Verified Functionality

Things actually confirmed working, by execution or direct code trace:

| Feature | Evidence |
|---|---|
| Supabase email/password signup & login (frontend-direct, bypasses backend) | `apps/web/src/app/(auth)/signup/page.tsx:49`, login page, both call `supabase.auth.signUp`/`signInWithPassword` directly |
| JWT bearer attachment on API calls | `apps/web/src/lib/api.ts:13-25` — axios interceptor injects Supabase session token |
| Org-membership checks on chat & meetings endpoints | `services/api/routers/chat.py:64-76` and `routers/meetings.py:70-83` — real `OrganizationMember` query, not just an org-ID string match |
| Worker: atomic job claiming | `services/worker/worker.py:43-54` — `SELECT ... FOR UPDATE SKIP LOCKED` |
| Worker: lease-based stall recovery | `worker.py:240-257` `reclaim_stalled_jobs()`, called every loop iteration |
| Worker: retry with exponential backoff, capped | `worker.py:106-135` `fail_job()`, `2**attempt*30`s, `MAX_RETRIES=3` |
| TypeScript compiles cleanly | `npx tsc --noEmit` in `apps/web` → 0 errors |
| Next.js production build succeeds (with placeholder env vars) | `npm run build` → exit 0, 19 routes, once `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` are set to any non-empty string |
| Python files are syntactically valid | `python -m py_compile` across all of `services/api` and `services/worker` → exit 0 |
| Service-role Supabase key not leaked to frontend bundle | grep of `apps/` for `SERVICE_ROLE` → zero matches |
| Data model / schema design (not its enforcement) | `infrastructure/migrations/initial_schema.sql` — tables, FKs, and a pgvector column are sensibly designed for the target feature set |

---

## 3. Partially Implemented Functionality

| Feature | What's real | What's missing |
|---|---|---|
| Chief of Staff agent | Real LLM call via `get_llm_for_workload` (Anthropic/OpenAI fallback), `services/api/agents/chief_of_staff.py` | No tools bound, no delegation, no deliverable persisted, no memory, no output verification — single `llm.invoke()` returning text |
| Task/Approval/Document/Agent-enable backend endpoints | CRUD logic itself (`routers/tasks.py`, `agents.py`, `approvals.py`, `documents.py`) is functionally written and would work in isolation | No org-membership check (see §6 P0), and nothing in the frontend actually calls most of them |
| Document indexing | Real schema: `pgvector` extension, `embedding vector(1536)` column, `ivfflat` index (`initial_schema.sql:9,250,381-382`) | `worker.py:206-225 _process_document` never chunks or embeds anything; it just sets `status='indexed', chunk_count=0` with a comment "In production: extract text, chunk, embed, store in pgvector" |
| Approval engine | Decision/expiry/audit-log logic in `routers/approvals.py` works as CRUD | Never invoked by any agent/tool code — no code anywhere creates an `Approval` row before an agent acts; it gates nothing in practice |
| Model provider configuration | Real Anthropic↔OpenAI fallback by workload tier (`base_agent.py:38-61`) | Hardcoded, not pluggable; ignores the per-org `model_config` JSON field entirely |
| RLS / tenant isolation at the DB layer | Policies exist and are syntactically correct for `tasks`/`messages`/`documents` | Enforced on only 3 of ~20 org-scoped tables; and moot everywhere because the backend connects as Postgres superuser, bypassing RLS outright (see §6) |
| Worker heartbeat/lease-refresh | `send_heartbeat()` function exists and is correctly written (`worker.py:80-91`) | Never called anywhere in the run loop — dead code; a long job's lease can expire mid-execution |

---

## 4. Missing Functionality

- **Job queueing.** `create_task` never writes to `job_queue` — the worker and API are completely disconnected (see §5 runtime blocker, §8).
- **Organizations API.** No router, no endpoint, exists to create an organization or complete onboarding. `main.py` registers only `health`, `tasks`, `agents`, `approvals`, `documents`, `chat`, `meetings`.
- **11 of 12 specialist agents' runtime execution.** Crash on a `TypeError` (wrong args to `build_agent_graph`) or `AttributeError` (`.ainvoke()` on an uncompiled `StateGraph`), or fail earlier with "Unknown agent role" (3 agents, catalog/prompt key mismatch).
- **Any agent tool.** `services/api/tools/` is an empty directory. Every tool named in the agent catalog (`web_research`, `document_analysis`, `code_execution_sandbox`, etc.) is a label in a dict, not a callable.
- **Agent-to-agent delegation.** No sub-task creation or handoff code exists anywhere.
- **Persistent agent/organizational memory.** `AgentMemory` model defined, never instantiated anywhere in the code.
- **Mem0 integration.** Dependency and API-key setting exist; zero SDK calls anywhere.
- **LiveKit voice meetings.** `services/voice-agent/` is an empty directory; no LiveKit package in backend requirements; frontend settings page self-labels this "unconfigured."
- **Gemini / NVIDIA / OpenAI-compatible model support.** Config settings and (for Gemini) a dependency exist; zero provider-client code anywhere.
- **Research tool source citations.** `AgentState.citations` field exists, never populated.
- **Scheduled/recurring tasks.** No cron/scheduler code anywhere in the repo.
- **Notifications.** Only a sidebar tab label; no table, model, or delivery mechanism.
- **Usage/cost tracking.** `ModelUsage` model defined with the right fields; never written anywhere.
- **Shared packages.** `packages/contracts/src` and `packages/agent-definitions/src` are both completely empty and unreferenced by any other part of the repo — dead workspace members.
- **Any automated test.** `tests/agent-evaluations`, `tests/e2e`, `tests/integration`, `tests/security` are all empty; no backend/worker unit tests exist; no ESLint config exists for the frontend.
- **Alembic migrations.** Listed as a dependency; no `alembic.ini`, no `env.py`, empty `versions/` — only one hand-written SQL file actually defines the schema.

---

## 5. Test Commands and Exact Results

| Suite | Command | Result |
|---|---|---|
| Frontend TypeScript | `npx tsc --noEmit` (apps/web) | **PASS** — 0 errors |
| Frontend production build, no env vars | `npm run build` (apps/web) | **FAIL** (exit 1) — `Error: @supabase/ssr: Your project's URL and API key are required...` during static prerender of `/signup` |
| Frontend production build, placeholder env vars | same, with `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY`/`NEXT_PUBLIC_API_URL` set to placeholders | **PASS** (exit 0) — 19 routes built |
| Frontend lint | `npm run lint` → `next lint` | **FAIL** (exit 1) — no ESLint config file exists anywhere in the repo; non-interactively errors instead of prompting |
| Frontend unit tests | `npm test` → `jest --passWithNoTests` | Reports "No tests found, exiting with code 0" — **zero test files exist**; the green exit code reflects no coverage, not passing tests |
| Backend Python syntax | `python -m py_compile` on every `.py` under `services/api`, `services/worker` | **PASS** — exit 0, no output |
| Backend dependency install (pinned, Python 3.14.3) | `pip install -r services/api/requirements.txt` | **FAIL** — `psycopg2-binary==2.9.10` and `asyncpg==0.30.0` have no Python 3.14 wheel and fail to build (no `pg_config`); `langfuse==2.67.0` does not exist on PyPI (real releases jump 2.60.x→3.0.0); `pillow==11.2.1`, `tiktoken==0.9.0`, `tenacity==9.1.0` pins don't exist for this interpreter either |
| Backend dependency install (version pins stripped) | same, unpinned | Succeeds, plus `greenlet` must be installed explicitly or `sqlalchemy.ext.asyncio` import fails |
| Backend app import | `python -c "import main"` (services/api, relaxed deps + greenlet) | **FAIL** — `pydantic.errors.PydanticUserError: model_config cannot be used as a model field name` (`schemas/agents.py:23`); the entire FastAPI app fails to start |
| Specialist agent graph call (isolated repro) | direct call matching `specialists.py:76`'s call site | **FAIL** — `TypeError: build_agent_graph() missing 1 required positional argument: 'task_id'` |
| Specialist agent role lookup (isolated repro) | calling with the role names the rest of the system (`agent_definitions.py`, `agents` router) actually uses, e.g. `market_research` | **FAIL** — `{"status": "error", "output": "Unknown agent role: market_research"}` (dict keys in `specialists.py` use different names: `market_researcher`, `strategy_advisor`, `legal_advisor`) |
| Backend unit tests | n/a | **NOT RUN — none exist** |
| Worker tests | n/a | **NOT RUN — none exist** |
| Database migration validation (Alembic) | n/a | **NOT RUN — Alembic not configured** (no `alembic.ini`, empty `versions/`) |
| SQL migration syntax | manual full read of `infrastructure/migrations/initial_schema.sql` (416 lines) | No syntax errors found; **but** `CREATE EXTENSION IF NOT EXISTS "pgvector"` (line 9) is very likely wrong — the real Postgres extension name is `vector`, not `pgvector` — this would abort the script on a real database before the `vector(1536)` columns and `ivfflat` index are reached. Not executed against a live Postgres (none reachable) |
| Integration tests | n/a | **NOT RUN — `tests/integration/` is empty** |
| Security tests | n/a | **NOT RUN — `tests/security/` is empty** |
| Playwright E2E | n/a | **NOT RUN — `tests/e2e/` is empty; no `playwright.config.*` anywhere; Playwright is not installed or configured at all** |
| Agent evaluations | n/a | **NOT RUN — `tests/agent-evaluations/` is empty; would also need live LLM API keys, none set in this environment** |

---

## 6. Runtime Blockers (Core User Journey, §3 of audit instructions)

**First hard blocker:** no real Supabase project is configured anywhere (only `.env.example`/`.env.local.example` exist, no real `.env`/`.env.local`), no Postgres is reachable on this machine (no `docker`, no `psql` in PATH), and the backend's pinned dependencies cannot even be installed on this machine's Python 3.14 (see §5). Nothing beyond the frontend's static UI could actually be executed.

Journey step verdicts:

1. **Register** — BLOCKED. Supabase client (`apps/web/src/lib/supabase/client.ts:3-7`) throws at construction with no env vars set; no backend registration endpoint exists at all regardless.
2. **Authenticate** — BLOCKED, same cause.
3. **Create an organization** — BLOCKED / feature does not exist. No `organizations` router anywhere in the backend; no DB trigger auto-provisions an org on signup; no code path anywhere inserts into the `organizations` table.
4. **Complete onboarding** — BLOCKED / confirmed fake. `apps/web/src/app/onboarding/page.tsx:39-44`: `handleFinish` is `await new Promise(r => setTimeout(r, 1500))` then a redirect, with the comment `// In production: call API to save onboarding data and create first task`. All collected form state is discarded.
5. **Enable Chief of Staff and Market Research agent** — CODE-REVIEWED-ONLY. Backend `POST /{role}/enable` (`routers/agents.py:37-71`) looks correctly written, but it is never called by the onboarding flow and no other UI wires to it (the "My AI Team" page uses local `useState` + hardcoded stat tiles, not this endpoint).
6. **Create a market research task** — CODE-REVIEWED-ONLY / UI not wired. Backend `POST /tasks/` is correctly written. The frontend "New Task" button has no `onClick` handler at all; the Tasks page renders a hardcoded `MOCK_TASKS` array; the real `useCreateTask` hook exists but is unused and targets a URL shape that doesn't even match the real backend route.
7. **Queue the task** — CODE-REVIEWED-ONLY, and actually missing: `create_task` never inserts into `job_queue`.
8. **Worker claims and executes** — CODE-REVIEWED-ONLY; the claiming/retry/stall-recovery logic itself is real and correct, but moot — nothing ever reaches the queue.
9. **Persist the result** — CODE-REVIEWED-ONLY, and incomplete even on paper: the worker updates `tasks.status` and inserts one `TaskEvent`, but never creates a `TaskRun` or `Deliverable` row, so `GET /tasks/{id}/runs` and `/deliverables` would return empty even after a "completed" task.
10. **Display completed deliverable in frontend** — BLOCKED by mock data; the Tasks UI shows `MOCK_TASKS` regardless of actual database state.
11. **Refresh and verify persistence** — not testable; nothing real was ever created to persist.

No servers were left running after this test; the only started background process (a pip install) completed and exited cleanly.

---

## 7. Security Vulnerabilities

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | **P0 — Cross-tenant IDOR** | `tasks`, `agents`, `approvals`, `documents` routers accept `org_id` as a client-supplied query parameter with **no check that the authenticated user is a member of that org**. Any authenticated user can read/write/cancel another organization's tasks, approvals, and documents (including file storage paths keyed on the caller-supplied `org_id`) by changing a query parameter. | `routers/tasks.py:15-17,22,29,48,51`; `routers/agents.py:20-104`; `routers/approvals.py:28,50-51`; `routers/documents.py:26,49,105-111`. `core/security.py:41-48` `require_org_member` is a dead stub that is never actually called by any router. Contrast with `chat.py`/`meetings.py`, which do this check correctly. |
| 2 | **P0 — RLS is non-functional** | Row-level security is enabled on only 3 of ~20 org-scoped tables, and is architecturally inert on all of them: the backend connects to Postgres as the superuser/table owner via a direct asyncpg connection (`core/config.py:13` default `DATABASE_URL`), and nothing in the codebase ever sets a session variable for `auth.uid()`. Superusers/owners bypass RLS unless `FORCE ROW LEVEL SECURITY` is set, which it never is. Tenant isolation today is **entirely** dependent on the broken per-endpoint checks in finding #1. | `infrastructure/migrations/initial_schema.sql:388-415`; `services/api/core/database.py:6-12`; repo-wide grep for `auth.uid`/`SET ROLE`/`set_config` → zero matches |
| 3 | **P1 — Approval engine does not gate anything** | No code anywhere creates an `Approval` row before an agent performs any action. The approval CRUD endpoints work in isolation but are never invoked by the agent/worker execution path. "Approval-gated external actions" is a UI/schema shell with zero enforcement. | grep for `Approval(` across `services/` → zero construction sites outside the model definition |
| 4 | **P1 — Tool permission allowlist is unenforced** | `OrganizationAgent.tool_allowlist` can be set via API but is never read by any code path (moot currently since no tools are implemented at all, but would remain unenforced once tools are added unless this is fixed). | `models/agents.py:20`; grep confirms zero read sites |
| 5 | **P2 — No usage/cost limiting** | `ModelUsage` table exists with the right columns but is never written to; there is no mechanism to cap spend per org or detect runaway usage. | `models/governance.py:47-62` |
| 6 | **P2 — Prompt-injection resistance is a single prompt line, not an engineered control** | The only mitigation in the codebase is one line of system-prompt text telling the model to treat web content as untrusted; there is no structural isolation between tool output and instructions, no output filtering. Low practical risk today only because no web-fetch tool is actually implemented yet. | `agents/specialists.py:16` |
| 7 | **Informational** | `useOrg()` on the frontend derives `orgId` from `user.user_metadata.organization_id`, a client-settable field from signup, never validated server-side as an org-membership relationship from the frontend's perspective. Combined with finding #1, this means the org a user operates "as" is essentially self-declared. | `apps/web/src/hooks/use-org.ts:25-26` |

---

## 8. Architecture Concerns

- **The job queue is a schema with no producer.** This is the single most consequential architectural gap: a well-built consumer (`worker.py`) exists for a table (`job_queue`) that no part of the API ever writes to. Until `create_task` (or an equivalent) enqueues a job, the worker is inert regardless of how correct its internals are.
- **Two parallel, disconnected execution paths for agents.** Chief of Staff bypasses the LangGraph orchestration entirely (direct `llm.invoke()`); the other 11 agents go through a graph-based path that was never finished (uncompiled graph, wrong call signature, mismatched role keys). There is no single, working "agent execution" abstraction yet.
- **Schema-first, service-layer-never development pattern.** This recurs across nearly every "original scope" feature in §7 of the audit (memory, usage tracking, document indexing, notifications): the SQLAlchemy models and migration are well-designed for the target feature, but no code in `services/` ever instantiates or queries them. This suggests schema design significantly outpaced implementation, and the schema should not be read as evidence of functionality.
- **Dead/placeholder workspace members.** `packages/contracts` and `packages/agent-definitions` are empty and unreferenced; the frontend duplicates agent definitions locally instead. If these packages are meant to be the real shared source of truth, nothing currently depends on them being correct.
- **`npm`/`workspaces` vs `pnpm`-workspace mismatch.** Root `package.json` declares `workspaces` (an npm/yarn field), which pnpm silently ignores and compensates for by auto-generating `pnpm-workspace.yaml`. Harmless today but a sign the workspace tooling hasn't been exercised end-to-end.
- **Dependency pins are stale/wrong for the stated Python version.** `requirements.txt` cannot be installed as-is on Python 3.14 (several packages have no wheel; `langfuse==2.67.0` doesn't exist on PyPI at all). Either the target Python version needs to be pinned down (e.g., 3.12) and documented, or the requirements need a real refresh — right now "Python 3.14+" in the README's prerequisites is actively misleading.
- **No CI, no test scaffolding at all.** There is no evidence any automated check has ever run against this codebase; the bugs found in this audit (Pydantic field collision, wrong function arity, mismatched dict keys, uncompiled graph) are all the kind a single unit test or even a successful `python -c "import main"` in CI would have caught immediately.

---

## 9. Prioritized Fixes

**P0 — blocks the application from running at all**
1. Rename the `model_config` field in `schemas/agents.py` (Pydantic v2 reserved name) so the FastAPI app can start.
2. Fix cross-tenant IDOR in `tasks`, `agents`, `approvals`, `documents` routers — require and verify org membership the same way `chat.py`/`meetings.py` already do correctly. Wire up or remove the dead `require_org_member` stub.
3. Make `create_task` (or an equivalent) actually insert a row into `job_queue` — without this, the worker can never do anything.
4. Fix `specialists.py`'s call to `build_agent_graph()` (correct argument order/arity) and ensure `build_agent_graph()` returns a compiled graph (`.compile()`) before anything calls `.ainvoke()` on it.
5. Reconcile the agent role-key names between `agent_definitions.py` (and the `agents` router/catalog) and `specialists.py`'s `_SYSTEM_PROMPTS` dict — currently 3 of 12 agents fail immediately on a name mismatch.
6. Fix `requirements.txt` pins so the backend is installable on a documented, supported Python version (test the exact version in CI).

**P1 — blocks the core user journey even once P0 is fixed**
7. Build an `organizations` router/endpoint and wire real onboarding (`apps/web/src/app/onboarding/page.tsx`) to actually create an org, enable agents, and create the first task via the real API instead of a `setTimeout`.
8. Wire every dashboard page (`tasks-page.tsx`, `approvals-page.tsx`, `documents-page.tsx`, `meetings-page.tsx`, `team-chat-page.tsx`, `ai-team-page.tsx`) to the real hooks that already exist (`use-tasks.ts`, `use-approvals.ts`, etc.) instead of the hardcoded `MOCK_*` arrays. Fix the URL-shape mismatch in `useCreateTask`.
9. Make the worker create `TaskRun`/`Deliverable` rows on completion so `/runs` and `/deliverables` return real data.
10. Wire `send_heartbeat()` into the worker's actual execution loop so long-running jobs don't lose their lease mid-execution.
11. Enable RLS (with `FORCE ROW LEVEL SECURITY`) with correct policies on every org-scoped table, or explicitly document that tenant isolation is API-layer-only and drop the RLS claim from the README until it's real; either way, don't rely on it as a security backstop in its current state.
12. Fix the likely-wrong `pgvector` extension name in `initial_schema.sql` (should be `vector`) before anyone attempts a real migration.
13. Add minimal automated tests — even a handful of pytest/vitest smoke tests that import the app and hit the three biggest routers — so regressions like the ones in this report are caught before merge.

**P2 — needed before any "scope" claims (LiveKit, Mem0, multi-model, memory, etc.) can be considered real**
14. Implement at least one real agent tool end-to-end (e.g., a web-search tool for Market Researcher) so the "research tools and citations" claim has any substance.
15. Implement the approval-gate enforcement path: an agent/tool action that actually creates an `Approval` row and halts execution until it's decided.
16. Either implement Mem0/LiveKit/Gemini/NVIDIA integrations for real, or remove the dependencies/env vars/UI affordances that currently imply they work.
17. Implement real usage/cost tracking (`ModelUsage` writes) before any usage-limit claims are made.
18. Configure Alembic properly (or explicitly drop it as a dependency) so schema changes have a real migration path.

---

## 10. Recommended Next Implementation Phase

Do not add new agent capabilities, new integrations, or new UI surfaces next. The highest-leverage work is making the twelve P0/P1 fixes above land as a single hardening pass, specifically in this order, because each unblocks the ability to verify the next:

1. Fix the Pydantic field collision and confirm `main.py` actually imports and the app starts.
2. Fix the cross-tenant IDOR (security-critical, small code change, high blast radius if shipped as-is).
3. Wire `job_queue` insertion into `create_task`, and fix the three specialist-agent bugs (call signature, uncompiled graph, role-key mismatch) so at least one specialist agent (recommend Market Researcher, since it's named explicitly in the required user journey) can run a task to completion against a real local Postgres instance.
4. Wire the onboarding flow and the Tasks page to real endpoints/hooks, replacing the mock data, so the full journey in §6 can be run and screenshotted for real, not code-reviewed.
5. Only after steps 1–4 are verified working against an actual local run (register → task → deliverable visible after a page refresh), begin writing the first real automated tests against that journey, and only after that, resume adding any of the still-missing §7 scope items.

Re-run this same audit methodology (static review + actual execution, no claims taken on faith) after that pass, before describing any subsequent milestone as "alpha-ready."

---

## Appendix: Feature Matrix

| Area | Feature | Status | Key evidence |
|---|---|---|---|
| Auth | Signup/login | Functional (frontend-direct) | `apps/web/src/app/(auth)/signup/page.tsx:49` |
| Auth | Backend JWT verification | Functional for routes that check it, but org-isolation missing on 4/6 routers | `services/api/routers/*.py`, `core/security.py:41-48` |
| Org | Organization creation | Missing | no `organizations` router in `main.py` |
| Org | Onboarding | Placeholder (fake delay, discards data) | `apps/web/src/app/onboarding/page.tsx:39-44` |
| Tasks | Backend CRUD | Functional in isolation; IDOR vulnerable | `routers/tasks.py` |
| Tasks | Frontend wiring | Placeholder (mock data) | `components/tasks/tasks-page.tsx` |
| Tasks | Job queueing | Missing | no insert into `job_queue` anywhere |
| Worker | Claim/retry/stall-recovery | Functional (in isolation; queue never populated) | `services/worker/worker.py` |
| Worker | Heartbeat | Dead code | `worker.py:80-91`, never called |
| Worker | Cancellation | Missing | `cancel_task` never touches `job_queue`; worker never checks |
| Worker | Deliverable persistence | Missing | no `TaskRun`/`Deliverable` rows ever created |
| Agents | Chief of Staff | Partial (executes, no tools/memory/delegation) | `agents/chief_of_staff.py` |
| Agents | 11 specialists | Broken (crash or role-mismatch at runtime) | `agents/specialists.py`, `agents/base_agent.py` |
| Agents | Tool calling | Missing | `services/api/tools/` empty |
| Agents | Memory | Missing (schema only) | `AgentMemory` model unused |
| Agents | Delegation | Missing | no sub-task/handoff code |
| Approvals | CRUD | Functional in isolation; IDOR vulnerable; never invoked by agents | `routers/approvals.py` |
| Documents | Upload/CRUD | Functional in isolation; IDOR vulnerable | `routers/documents.py` |
| Documents | Indexing/retrieval (RAG) | Placeholder (schema real, pipeline faked) | `worker.py:206-225` |
| Meetings/Voice | LiveKit | Missing | `services/voice-agent/` empty |
| Memory | Mem0 | Missing | dependency only, zero SDK calls |
| Models | Gemini / NVIDIA | Missing | dead config, zero client code |
| Scheduling | Recurring tasks | Missing | no scheduler code |
| Notifications | Delivery | Missing | UI label only |
| Governance | Usage/cost tracking | Missing | `ModelUsage` unused |
| Security | RLS | Non-functional | bypassed by superuser connection; 3/20 tables have any policy |
| Security | Cross-tenant isolation | **Vulnerable (P0)** | see §7 |
| Testing | Any automated test | Missing | all `tests/` subdirectories empty |
| Tooling | ESLint | Not configured | no config file anywhere |
| Tooling | Alembic | Not configured | no `alembic.ini`, empty `versions/` |
| Shared packages | `packages/contracts`, `packages/agent-definitions` | Dead/empty | zero files, zero references |
