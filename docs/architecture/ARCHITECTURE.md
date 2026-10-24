# VenturePilot AI — Architecture

## Overview

VenturePilot AI is a multi-tenant SaaS application built as a modular monolith with a separate background worker service.

```
┌─────────────────────────────────────────────────────────────┐
│                     Founder's Browser                        │
│                   Next.js 15 (App Router)                    │
│          Tailwind CSS + shadcn/ui + TanStack Query          │
└─────────────────────────────┬───────────────────────────────┘
                              │ HTTPS / JWT
┌─────────────────────────────▼───────────────────────────────┐
│                    FastAPI (Python 3.14)                      │
│               Pydantic + SQLAlchemy 2 + Alembic              │
│    Routers: tasks, agents, approvals, documents, meetings    │
└───────────┬─────────────────┬───────────────────────────────┘
            │                 │
┌───────────▼───┐  ┌──────────▼──────────────────────────────┐
│  Supabase     │  │         PostgreSQL (Supabase)             │
│  - Auth (JWT) │  │  - All application tables                │
│  - Storage    │  │  - pgvector (document embeddings)        │
│  - Realtime   │  │  - job_queue (background jobs)           │
└───────────────┘  │  - Row Level Security                    │
                   └──────────┬───────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────┐
│               Background Worker (Python)                      │
│    PostgreSQL job queue → Agent execution → LangGraph        │
│         Heartbeats · Retries · Checkpoints                   │
└─────────────────────────────┬───────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────┐
│                   AI Provider Abstraction                     │
│   Anthropic (Claude) · OpenAI (GPT) · Google (Gemini)       │
│              Langfuse observability tracing                   │
└─────────────────────────────────────────────────────────────┘
```

## Key Design Decisions

### 1. Modular monolith over microservices
The API and worker are separate processes but share the same codebase. This simplifies deployment, reduces network hops, and avoids distributed transaction complexity at this stage.

### 2. PostgreSQL job queue over Redis/RabbitMQ
Using `job_queue` table with `SELECT ... FOR UPDATE SKIP LOCKED` provides:
- Transactional job claiming (no double-processing)
- Durable persistence without additional infrastructure
- Easy observability through standard SQL queries
- Lease-based heartbeating for worker failure detection

### 3. Supabase Auth over custom JWT
Delegates authentication complexity to a battle-tested service while retaining full control of application data.

### 4. LangGraph for agent orchestration
Provides stateful, resumable agent workflows with checkpoint support, enabling long-running tasks to survive worker restarts.

### 5. Row-level security
All sensitive tables have RLS policies enforced at the database layer, providing defense-in-depth against API authorization bugs.

## Security Model

- Every API request validates the Supabase JWT
- Organization membership is checked for every multi-tenant resource
- Agents cannot escalate their own permissions
- External actions (email, web form submission) require explicit founder approval
- Approval records are bound to specific operations — changing the operation invalidates the approval
- Audit log captures all significant actions with actor, resource, timestamp

## Agent Execution Model

```
Founder Request
    │
    ▼
Chief of Staff (LangGraph)
    │ decomposes into tasks
    ├── Task 1 → Market Researcher → job_queue → Worker → LLM → Deliverable
    ├── Task 2 → Finance Analyst → job_queue → Worker → LLM → Deliverable
    └── Task 3 → Awaiting approval → Approval record → Founder decision
```

Each task run:
1. Claims a job from `job_queue` (atomic, lease-based)
2. Initializes a LangGraph workflow for the agent role
3. Executes with tool calls tracked against limits
4. Persists checkpoints to survive worker restarts
5. Records token usage and estimated cost
6. Creates a deliverable on success
7. Updates task status
8. Sends heartbeat every 30 seconds

## Multi-tenant Data Isolation

Every table with organizational data includes `organization_id`.
Row-level security policies enforce that users can only access data from organizations they belong to.
The API layer performs an additional membership check before returning any resource.
The service role (used by the worker) bypasses RLS but is never exposed to end users.
