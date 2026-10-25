from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..core.database import get_db
from ..core.security import require_org_member
from ..models.agents import OrganizationAgent
from ..schemas.agents import AgentEnableRequest, AgentConfigUpdate, AgentResponse
from ..lib.agent_definitions import AGENT_DEFINITIONS

router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("/definitions")
async def list_agent_definitions():
    """Return the catalog of available agent types."""
    return AGENT_DEFINITIONS


@router.get("/", response_model=list[AgentResponse])
async def list_org_agents(
    org_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(
        select(OrganizationAgent)
        .where(
            OrganizationAgent.organization_id == org_id,
            OrganizationAgent.deleted_at.is_(None),
        )
        .order_by(OrganizationAgent.created_at)
    )
    return result.scalars().all()


@router.post("/{role}/enable", response_model=AgentResponse)
async def enable_agent(
    role: str,
    org_id: str = Query(...),
    payload: AgentEnableRequest = ...,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    definition = next((d for d in AGENT_DEFINITIONS if d["role"] == role), None)
    if not definition:
        raise HTTPException(status_code=404, detail=f"Agent role '{role}' not found")

    result = await db.execute(
        select(OrganizationAgent).where(
            OrganizationAgent.organization_id == org_id,
            OrganizationAgent.role == role,
            OrganizationAgent.deleted_at.is_(None),
        )
    )
    agent = result.scalar_one_or_none()

    if not agent:
        agent = OrganizationAgent(
            organization_id=org_id,
            role=role,
            name=definition["name"],
            is_enabled=payload.is_enabled,
        )
        db.add(agent)
    else:
        agent.is_enabled = payload.is_enabled

    await db.commit()
    await db.refresh(agent)
    return agent


@router.patch("/{role}/config", response_model=AgentResponse)
async def update_agent_config(
    role: str,
    org_id: str = Query(...),
    payload: AgentConfigUpdate = ...,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(
        select(OrganizationAgent).where(
            OrganizationAgent.organization_id == org_id,
            OrganizationAgent.role == role,
            OrganizationAgent.deleted_at.is_(None),
        )
    )
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not configured for this organization")

    if payload.model_settings:
        agent.model_settings = payload.model_settings
    if payload.system_prompt_override is not None:
        agent.system_prompt_override = payload.system_prompt_override
    if payload.tool_allowlist is not None:
        agent.tool_allowlist = payload.tool_allowlist
    if payload.budget_usd_per_month is not None:
        agent.budget_usd_per_month = payload.budget_usd_per_month

    await db.commit()
    await db.refresh(agent)
    return agent
