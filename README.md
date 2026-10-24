# VenturePilot AI

**An AI-native business operating system and virtual AI founding team.**

VenturePilot AI gives entrepreneurs and founders access to a coordinated team of 12 specialized AI agents that operate like a real workforce — with persistent memory, durable task execution, and complete auditability.

## What It Does

- **12 Specialist Agents**: Chief of Staff, Strategy Advisor, Market Researcher, Product Manager, Technical Architect, Software Engineer, UX Designer, Marketing Strategist, Growth Specialist, Finance Analyst, Sales & Operations, Legal Advisor
- **Durable Background Execution**: Tasks run in PostgreSQL-backed workers that continue when you close the browser
- **Company Memory**: Verified organizational facts, document knowledge base, execution history
- **Team Chat**: Real-time communication with AI agents across channels
- **Meetings with Voice**: Schedule meetings, join via LiveKit, get transcripts and action items
- **Approval Engine**: Every consequential agent action requires founder approval
- **Multi-tenant Security**: Row-level security, organization isolation, audit logs

## Quick Start

### Prerequisites
- Node.js 24+, pnpm 11+
- Python 3.14+
- PostgreSQL (via Supabase recommended)

### 1. Set Up Environment

```bash
cp .env.example .env
# Edit .env with your Supabase, AI provider, and LiveKit credentials
```

### 2. Install Frontend Dependencies

```bash
cd apps/web
pnpm install
```

### 3. Install Backend Dependencies

```bash
cd services/api
pip install -r requirements.txt
```

### 4. Initialize Database

```bash
psql $DATABASE_URL -f infrastructure/migrations/initial_schema.sql
```

### 5. Run Development Servers

```bash
# Terminal 1 — Frontend
cd apps/web && pnpm dev

# Terminal 2 — API
cd services/api && uvicorn main:app --reload --port 8000

# Terminal 3 — Worker
cd services/worker && python worker.py
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

```
apps/web/          — Next.js 15 frontend (App Router, TypeScript, Tailwind)
services/api/      — FastAPI backend (Python, SQLAlchemy 2, Alembic)
services/worker/   — Background worker (PostgreSQL job queue, LangGraph)
services/voice-agent/ — LiveKit voice agent (meetings)
infrastructure/    — Database migrations, deployment config
packages/          — Shared contracts and agent definitions
tests/             — Integration, E2E, security, agent evaluations
docs/              — Architecture, product, and operations documentation
```

## Required Credentials

| Service | Purpose | Required |
|---------|---------|----------|
| Supabase | Database, Auth, Storage | Yes |
| Anthropic / OpenAI | AI model providers | At least one |
| LiveKit | Real-time meetings | For meetings |
| Langfuse | AI observability | Optional |
| Mem0 | Persistent agent memory | Optional |

## Implementation Status

See [IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) for the current feature matrix.

## Security

This is a private alpha. Key security measures:
- Supabase Auth with JWT validation
- Row-level security on all sensitive tables
- Organization isolation enforced at API layer
- All agent external actions require approval
- No credentials stored in plaintext
- Input validation via Pydantic
- Audit log for all significant events

## License

Private — All rights reserved. VenturePilot AI © 2026.
