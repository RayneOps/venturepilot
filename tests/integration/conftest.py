"""
Shared fixtures for the P0-recovery integration tests.

These tests exercise the real FastAPI app, the real worker claim/execute
logic, and a real Postgres database — they do NOT mock the database layer.
They DO stub the LLM boundary (no API key is required to run them) and
bypass Supabase token verification via FastAPI's dependency_overrides,
since no live Supabase project is required to prove the app's own logic
is correct.

Requires a reachable Postgres with the project's schema already applied,
pointed to by DATABASE_URL (asyncpg URL) / DATABASE_URL_SYNC. Tests skip
with a clear reason if no database is reachable, rather than failing the
whole suite in an environment that doesn't have one configured.
"""
import os
import sys
import uuid

import pytest
import pytest_asyncio

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "services"))
sys.path.insert(0, os.path.join(REPO_ROOT, "services", "api"))
sys.path.insert(0, os.path.join(REPO_ROOT, "services", "worker"))

os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5433/venturepilot")
os.environ.setdefault("DATABASE_URL_SYNC", "postgresql://postgres:postgres@localhost:5433/venturepilot")
os.environ.setdefault("SUPABASE_URL", "http://localhost:9999")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-placeholder")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-placeholder")


@pytest_asyncio.fixture(scope="session")
async def _db_available():
    """Skip the whole module cleanly if no Postgres is reachable."""
    from api.core.database import AsyncSessionLocal
    from sqlalchemy import text
    try:
        async with AsyncSessionLocal() as db:
            await db.execute(text("SELECT 1"))
    except Exception as e:
        pytest.skip(f"No reachable Postgres for integration tests: {e}")


@pytest_asyncio.fixture
async def seeded_orgs(_db_available):
    """Two orgs, two users, one each — the baseline cross-tenant fixture.

    There is no organizations-create API in this recovery pass's scope,
    so fixtures are seeded directly at the DB layer, same as production
    would via whatever onboarding flow eventually creates them.
    """
    from api.core.database import AsyncSessionLocal
    from sqlalchemy import text

    org_a, org_b = str(uuid.uuid4()), str(uuid.uuid4())
    user_a, user_b = str(uuid.uuid4()), str(uuid.uuid4())

    async with AsyncSessionLocal() as db:
        await db.execute(text("INSERT INTO organizations (id, name, slug) VALUES (:id, 'Test Org A', :slug)"),
                          {"id": org_a, "slug": f"org-a-{org_a[:8]}"})
        await db.execute(text("INSERT INTO organizations (id, name, slug) VALUES (:id, 'Test Org B', :slug)"),
                          {"id": org_b, "slug": f"org-b-{org_b[:8]}"})
        await db.execute(text("INSERT INTO organization_members (id, organization_id, user_id) VALUES (:id, :org, :user)"),
                          {"id": str(uuid.uuid4()), "org": org_a, "user": user_a})
        await db.execute(text("INSERT INTO organization_members (id, organization_id, user_id) VALUES (:id, :org, :user)"),
                          {"id": str(uuid.uuid4()), "org": org_b, "user": user_b})
        await db.execute(
            text("INSERT INTO organization_agents (id, organization_id, role, name, is_enabled) "
                 "VALUES (:id, :org, 'market_research', 'Market Researcher', true)"),
            {"id": str(uuid.uuid4()), "org": org_a},
        )
        await db.commit()

    yield {"org_a": org_a, "org_b": org_b, "user_a": user_a, "user_b": user_b}

    async with AsyncSessionLocal() as db:
        for tbl in ("job_queue", "task_events", "deliverables", "task_runs", "tasks",
                    "organization_agents", "organization_members", "organizations"):
            await db.execute(text(f"DELETE FROM {tbl} WHERE organization_id IN (:a, :b)" if tbl != "organizations"
                                   else f"DELETE FROM {tbl} WHERE id IN (:a, :b)"),
                              {"a": org_a, "b": org_b})
        await db.commit()


@pytest.fixture
def stub_llm(monkeypatch):
    """Replace the real LLM call with a deterministic stub — no API key,
    no network call, no cost. Proves the graph/worker/persistence wiring
    independent of any specific model provider being reachable."""
    from langchain_core.messages import AIMessage

    class _StubLLM:
        def invoke(self, messages):
            return AIMessage(content="STUBBED OUTPUT: this is a deterministic test response.")

    import api.agents.base_agent as base_agent

    def _stub_get_llm(workload, provider_override=None):
        return _StubLLM()

    monkeypatch.setattr(base_agent, "get_llm_for_workload", _stub_get_llm)
    # chief_of_staff.py imports get_llm_for_workload by name into its own
    # module namespace, so base_agent's patch alone won't reach it.
    import api.agents.chief_of_staff as chief_of_staff
    monkeypatch.setattr(chief_of_staff, "get_llm_for_workload", _stub_get_llm)
    yield
