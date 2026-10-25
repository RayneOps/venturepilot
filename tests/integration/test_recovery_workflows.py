"""
Regression tests for the P0/P1 recovery fixes described in
docs/ALPHA_VERIFICATION_REPORT.md. Each test name maps to one acceptance
criterion from that recovery pass; if one of these regresses, a specific,
previously-broken real-world flow is broken again.

Run with a local Postgres reachable at DATABASE_URL (see conftest.py for
the default), with infrastructure/migrations/initial_schema.sql applied:

    pytest tests/integration/test_recovery_workflows.py -v
"""
import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

pytestmark = pytest.mark.asyncio


def _override_user(user_id):
    async def _get():
        return {"id": user_id, "email": f"{user_id}@example.com", "metadata": {}}
    return _get


@pytest_asyncio.fixture
async def client():
    from api.main import app
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


async def test_app_imports_and_starts():
    """Regression guard for the Pydantic model_config field collision and
    the main.py meetings router/model import-name collision, both of
    which previously prevented the FastAPI app from starting at all."""
    from api.main import app
    assert app is not None
    assert len(app.routes) > 0


async def test_create_task_enqueues_job(client, seeded_orgs):
    """Regression guard: create_task previously never inserted into
    job_queue, so the worker's claim loop could never see a new task."""
    from api.core.database import AsyncSessionLocal
    from api.core.security import get_current_user
    from api.main import app

    app.dependency_overrides[get_current_user] = _override_user(seeded_orgs["user_a"])
    resp = await client.post(
        f"/api/v1/tasks/?org_id={seeded_orgs['org_a']}",
        json={"title": "Test task", "instructions": "Do the thing."},
    )
    assert resp.status_code == 201, resp.text
    task = resp.json()
    assert task["status"] == "queued"

    async with AsyncSessionLocal() as db:
        row = (await db.execute(
            text("SELECT job_type, status, organization_id FROM job_queue WHERE task_id = :tid"),
            {"tid": task["id"]},
        )).fetchone()
    assert row is not None, "no job_queue row was created for the new task"
    assert row.job_type == "execute_agent_task"
    assert row.status == "queued"

    app.dependency_overrides.clear()


async def test_worker_claims_and_executes_job_and_persists_deliverable(client, seeded_orgs, stub_llm):
    """Regression guard for: the uncompiled LangGraph (.ainvoke() on a
    StateGraph), the wrong build_agent_graph() call signature, the
    incomplete AgentState, the role-key mismatches, and the missing
    TaskRun/Deliverable persistence — all previously made every specialist
    agent except (partially) chief_of_staff crash or silently not persist
    anything."""
    from api.core.database import AsyncSessionLocal
    from api.core.security import get_current_user
    from api.main import app
    from worker import Worker

    async with AsyncSessionLocal() as db:
        agent_row = (await db.execute(
            text("SELECT id FROM organization_agents WHERE organization_id = :o AND role = 'market_research'"),
            {"o": seeded_orgs["org_a"]},
        )).fetchone()

    app.dependency_overrides[get_current_user] = _override_user(seeded_orgs["user_a"])
    resp = await client.post(
        f"/api/v1/tasks/?org_id={seeded_orgs['org_a']}",
        json={
            "title": "Research task",
            "instructions": "Research something.",
            "assigned_agent_id": str(agent_row.id),
        },
    )
    assert resp.status_code == 201, resp.text
    task_id = resp.json()["id"]

    w = Worker()
    async with AsyncSessionLocal() as db:
        claimed = await w.claim_job(db)
    assert claimed is not None, "worker did not claim the job (atomic claim regression)"
    assert str(claimed["task_id"]) == task_id

    result = await w.process_job(claimed)
    assert result.get("status") == "completed", f"agent execution did not complete: {result}"

    async with AsyncSessionLocal() as db:
        await w.complete_job(db, claimed["id"], result)
        run_row = (await db.execute(
            text("SELECT status FROM task_runs WHERE task_id = :tid"), {"tid": task_id}
        )).fetchone()
        deliv_row = (await db.execute(
            text("SELECT title, content FROM deliverables WHERE task_id = :tid"), {"tid": task_id}
        )).fetchone()

    assert run_row is not None and run_row.status == "completed"
    assert deliv_row is not None, "no Deliverable row was persisted for a completed task"
    assert deliv_row.content

    resp = await client.get(f"/api/v1/tasks/{task_id}/deliverables?org_id={seeded_orgs['org_a']}")
    assert resp.status_code == 200
    assert len(resp.json()) == 1, "deliverables endpoint does not reflect the persisted deliverable"

    app.dependency_overrides.clear()


async def test_cross_tenant_access_is_denied(client, seeded_orgs):
    """Regression guard for the P0 IDOR: tasks/agents/approvals/documents
    previously trusted a client-supplied org_id with no membership check,
    letting any authenticated user read/write another org's data."""
    from api.core.security import get_current_user
    from api.main import app

    app.dependency_overrides[get_current_user] = _override_user(seeded_orgs["user_a"])
    resp = await client.post(
        f"/api/v1/tasks/?org_id={seeded_orgs['org_a']}",
        json={"title": "Org A's task"},
    )
    assert resp.status_code == 201
    task_id = resp.json()["id"]

    # user_b is a member of org_b only; querying org_a's data must be denied.
    app.dependency_overrides[get_current_user] = _override_user(seeded_orgs["user_b"])

    resp = await client.get(f"/api/v1/tasks/?org_id={seeded_orgs['org_a']}")
    assert resp.status_code == 403

    resp = await client.post(f"/api/v1/tasks/?org_id={seeded_orgs['org_a']}", json={"title": "Should be denied"})
    assert resp.status_code == 403

    resp = await client.get(f"/api/v1/tasks/{task_id}/deliverables?org_id={seeded_orgs['org_a']}")
    assert resp.status_code == 403

    app.dependency_overrides.clear()


async def test_require_org_member_logic_unit():
    """Pure unit test of the membership check, independent of the HTTP
    layer — a non-member is rejected, a real member is allowed."""
    from unittest.mock import AsyncMock, MagicMock
    from fastapi import HTTPException
    from api.core.security import require_org_member

    db = AsyncMock()
    db.execute.return_value = MagicMock(scalar_one_or_none=MagicMock(return_value=None))
    with pytest.raises(HTTPException) as exc_info:
        await require_org_member(org_id="some-org", user={"id": "u1"}, db=db)
    assert exc_info.value.status_code == 403

    db2 = AsyncMock()
    db2.execute.return_value = MagicMock(scalar_one_or_none=MagicMock(return_value=object()))
    result = await require_org_member(org_id="some-org", user={"id": "u1"}, db=db2)
    assert result == {"id": "u1"}
