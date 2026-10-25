# VenturePilot AI — Ruflo Evaluation and P0 Recovery: Verification Report

**Date:** 2026-10-25/26
**Branches:** `ruflo-evaluation` (tool evaluation, no app code), `p0-recovery` (all fixes below, branched from `master` at `2001d4b`)
**Starting point:** `docs/ALPHA_VERIFICATION_REPORT.md`, the independent audit that found the app did not run end-to-end.

This report covers two things: (1) whether Ruflo was adopted as a coordination harness, and (2) real, live verification — not just code review — that the six recovery tasks now satisfy the stated acceptance criteria, against an actual local PostgreSQL instance and a real LLM call.

---

## 1. Ruflo evaluation outcome

**Not adopted.** Full writeup: `docs/RUFLO_EVALUATION.md` on the `ruflo-evaluation` branch. Summary: Ruflo (formerly Claude Flow) carries a documented history of a maximum-severity vulnerability (CVE-2026-59726, CVSS 10.0 — unauthenticated RCE via its MCP bridge, exposed to the network by default before v3.16.3), independent reports of a stubbed execution core behind its claimed feature set, and no capability the six well-scoped recovery tasks actually needed. No Ruflo dependency, config, or MCP registration was ever added to this repo — there was nothing experimental to remove. Coordination instead used Claude Code's native parallel subagents, each in an isolated `git worktree`, merged sequentially with review and tests as a gate before each merge — exactly the "no conflicting agents on the same files, review and test before merge" requirement, without adding a third-party orchestration layer.

---

## 2. What was actually done

Six recovery tasks were run as isolated, reviewed, and tested work:

| # | Task | How |
|---|---|---|
| 1 | Repair FastAPI startup / Pydantic config | Isolated worktree agent; reviewed diff; merged |
| 2 | Connect task creation to the job queue | Done directly, after reading the exact worker/schema contracts |
| 3 | Repair LangGraph compilation, role mappings, execution contracts | Isolated worktree agent; reviewed diff; merged |
| 4 | Replace frontend mock data with real API hooks | Isolated worktree agent; reviewed diff; merged |
| 5 | Fix cross-tenant auth + DB access policies | Isolated worktree agent; reviewed diff; merged |
| 6 | Automated tests for the repaired workflows | Done directly, as a committed pytest suite, run against a real local Postgres |

Each worktree touched a disjoint set of files from the others running in parallel; the one unavoidable overlap (two tasks both touching `routers/agents.py` / `routers/tasks.py`) was handled by merging sequentially, not running those agents concurrently — git's three-way merge combined both sets of changes cleanly in both cases, verified by re-reading the merged file.

**A real local PostgreSQL 16.4 instance was stood up** (portable EDB binaries, no admin rights, no Docker needed — this machine has neither) specifically so these fixes could be verified by actual execution rather than static review alone, matching the standard the original audit held itself to.

### Bugs found only because this ran against a real database (not caught by any prior static review)

1. **Every SQLAlchemy model used `String(36)` for columns that are native `UUID` columns in Postgres.** This passed every code review because it "looks right," but the moment any filtered query ran for real, Postgres rejected it: `operator does not exist: uuid = character varying`. This affected every single org-scoped query in the backend, including the brand-new `require_org_member` check. Fixed by switching all 74 affected column declarations across 7 model files to `sqlalchemy.dialects.postgresql.UUID`.
2. **`job_queue.scheduled_at` is `NOT NULL DEFAULT NOW()`** in SQL, but the SQLAlchemy model added for this recovery pass didn't declare a matching `server_default`, so every insert sent an explicit `NULL` and violated the constraint.
3. **`Task.deliverables` is accessed during API response serialization**, but its default lazy-loading strategy requires IO outside the async session's active context, raising `MissingGreenlet` on every `create_task`/list call. Fixed by switching that relationship to `lazy="selectin"`.
4. **The worker crashed instead of recording a failure** when an agent run failed before producing output (e.g. a transient LLM provider timeout): `result.get("output", "fallback")` only substitutes the fallback when the key is *missing*, not when it's present but `None` — so a `None` was written into a `NOT NULL` column and crashed the whole worker process on what should have been an ordinary, already-handled failure.

None of these four were visible from the static-only audit. They are now fixed, and the new committed test suite covers the paths that exposed them.

### NVIDIA provider wiring (not one of the original six tasks, added to satisfy acceptance criterion #4)

The audit found `NVIDIA_API_KEY` was declared in config and `.env.example` with zero client code anywhere. You provided a real (trial) NVIDIA key to let a specialist agent make one real LLM call. Since NVIDIA's NIM endpoint is OpenAI-compatible, `get_llm_for_workload` now has a third fallback branch reusing `ChatOpenAI` against NVIDIA's `base_url`. Probing the live API with your key found that most of the ~85 catalog models return `404 Function not found for account` for this specific trial account — only `meta/llama-3.2-11b-vision-instruct` (and its 90b sibling) were actually invokable, so those are the current defaults. **Note:** your key was used only as a local environment variable for this session's verification; it was never written to any tracked file, and the editor buffer that briefly showed it pasted into `.env.example` was never saved to disk.

---

## 3. Acceptance criteria — live verification results

Every criterion below was checked by actually executing the system against the real local Postgres instance, not by code review alone, except where noted.

| Criterion | Result | Evidence |
|---|---|---|
| Backend starts successfully | ✅ PASS | `test_app_imports_and_starts` — the app object builds with >0 routes; this is the regression guard for the Pydantic collision and the `main.py` import-shadowing bug |
| Authenticated task creation persists a queued job | ✅ PASS | `test_create_task_enqueues_job` — real `POST /api/v1/tasks/` returns 201 with `status: "queued"`, and a matching `job_queue` row exists with `job_type: "execute_agent_task"` |
| Worker claims and executes the job | ✅ PASS | Real atomic claim (`SELECT ... FOR UPDATE SKIP LOCKED`) observed claiming the exact job just created; `process_job` runs to completion |
| At least one specialist agent completes a real task | ✅ PASS | **Market Researcher** (a specialist, not the orchestrator) completed a real task via a real NVIDIA LLM call, producing an actual TAM/SAM/SOM analysis. First attempt hit a transient `504` from NVIDIA's endpoint (external, not a bug); retried and completed. The committed regression suite uses a stubbed LLM instead (deterministic, free, no network dependency for CI), since asserting on a *specific* live model's wording isn't a stable regression test — the live run is the one-time proof the wiring is real. |
| Deliverable is persisted | ✅ PASS | A real `Deliverable` row (`title: "Market Researcher output"`, real content) exists, created by the worker after agent completion |
| Frontend displays actual task state | ✅ PASS (API-level; not a browser screenshot) | `GET /api/v1/tasks/{id}/deliverables` returns the real persisted deliverable; separately, Task 4 verified (via `tsc`/build and manual re-read) that `tasks-page.tsx` and friends call these exact real hooks/endpoints instead of mock data. No live browser session was opened in this environment — that remains the one gap between this and a literal screenshot |
| Cross-tenant access tests fail securely | ✅ PASS | Real test: a second org/user combination gets `403 Not a member of this organization` on list, create, and deliverable-read against the first org's data — three separate checks, all real HTTP calls against the real DB |
| Automated regression tests pass | ✅ PASS | `tests/integration/test_recovery_workflows.py` — 5/5 passed in 3.65s against the real local Postgres, stubbed LLM, no external dependency. Run with `pytest tests/integration/test_recovery_workflows.py -v` |

**All eight acceptance criteria are met**, with the one honestly-flagged exception that "frontend displays actual task state" was proven at the API level plus prior static frontend-wiring verification, not by opening a browser — this machine's setup didn't make a quick browser-driven check practical within this pass, and it's the one item worth doing next if you want the literal screenshot.

---

## 4. What this does *not* yet cover

Scope was deliberately held to the six listed tasks plus what their own acceptance criteria required — consistent with "do not add major new features yet":

- **No real Supabase project exists in this environment.** Registration/login/organization-creation through the actual Supabase-backed frontend flow was not exercised live; `get_current_user`'s real behavior (verifying a live Supabase JWT) was bypassed via dependency override for testing, which is standard practice but means Supabase's own token-verification path itself wasn't re-tested here (it wasn't broken by anything in this pass, either).
- **No `organizations`-create API exists** — this was true before this recovery pass and remains true; it was never one of the six tasks. Test fixtures seed organizations directly at the DB layer.
- Everything else flagged as **Missing** or **Placeholder** in the original `docs/ALPHA_VERIFICATION_REPORT.md` §4/§6/§7 (LiveKit, Mem0, document RAG, agent-to-agent delegation, scheduling, notifications, usage/cost tracking, the other 10 specialist agents' tool-calling capability, etc.) is **unchanged by this pass** — none of that was in scope for these six tasks, and none of it was touched.

---

## 5. Cleanup performed

- All four parallel worktree agents' branches were reviewed, merged into `p0-recovery`, and deleted after merge (their commits are preserved in `p0-recovery`'s history).
- Scratch files created solely for verification (relaxed-pin requirements copies, repro scripts, the temporary local Postgres instance and its data directory, a placeholder-env-var `.env.local` used once to test the frontend build) all live under this session's scratchpad directory, never in the repository.
- The local Postgres instance stood up for this verification is being stopped after this report is delivered; it is not part of the repository or any committed infrastructure change.
- `p0-recovery` is left as a branch, not merged into `master` — per "require independent review before merging," that merge decision is yours to make.
