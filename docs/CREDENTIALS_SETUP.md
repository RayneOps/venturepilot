# Credentials Setup Guide

This guide walks you through the exact steps to go from a blank `.env` to a fully running VenturePilot AI instance.

## Step 1 — Supabase (required)

1. Go to [supabase.com](https://supabase.com) → New project
2. Once provisioned, open **Project Settings → API**
3. Copy into `.env`:
   ```
   SUPABASE_URL=https://<your-project-ref>.supabase.co
   SUPABASE_ANON_KEY=<your-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
   ```
4. Open **Project Settings → Database** → copy the **Connection string** (URI mode):
   ```
   DATABASE_URL=postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres
   ```
5. Run the schema:
   ```
   psql $DATABASE_URL -f infrastructure/migrations/initial_schema.sql
   ```
6. In Supabase dashboard → **Storage** → create a bucket named `documents` (set to private)
7. Copy the bucket name into `.env`:
   ```
   SUPABASE_STORAGE_BUCKET=documents
   ```

## Step 2 — AI Provider (at least one required)

### Anthropic (recommended)
1. [console.anthropic.com](https://console.anthropic.com) → API Keys → Create key
2. `.env`:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

### OpenAI (fallback)
1. [platform.openai.com](https://platform.openai.com) → API Keys → Create key
2. `.env`:
   ```
   OPENAI_API_KEY=sk-...
   ```

The system uses Anthropic by default and falls back to OpenAI. At least one must be set for agents to execute.

## Step 3 — Frontend env file

Create `apps/web/.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Step 4 — Install and start

```powershell
# Frontend
cd apps/web
npm install --legacy-peer-deps
npm run dev             # → http://localhost:3000

# Backend (new terminal)
cd services/api
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Worker (new terminal)
cd services/worker
python worker.py
```

## Optional: LiveKit (voice meetings)

1. [cloud.livekit.io](https://cloud.livekit.io) → New project → API Keys
2. `.env`:
   ```
   LIVEKIT_URL=wss://<your-subdomain>.livekit.cloud
   LIVEKIT_API_KEY=<api-key>
   LIVEKIT_API_SECRET=<api-secret>
   ```

## Optional: Langfuse (AI observability)

1. [cloud.langfuse.com](https://cloud.langfuse.com) → New project → Settings → API Keys
2. `.env`:
   ```
   LANGFUSE_PUBLIC_KEY=pk-lf-...
   LANGFUSE_SECRET_KEY=sk-lf-...
   LANGFUSE_HOST=https://cloud.langfuse.com
   ```

## Verify everything is working

1. Open `http://localhost:3000` — you should see the login page
2. Sign up → complete onboarding
3. Navigate to Command Center — metrics should load
4. Open AI Team → enable an agent
5. Go to Tasks → create a task and assign to Chief of Staff
6. Watch the worker terminal — you should see job claiming and execution logs
7. Return to Tasks — status should update to `completed`
