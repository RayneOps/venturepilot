"""Meetings router."""
import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel

from ..core.database import get_db
from ..core.security import get_current_user
from ..models.meetings import Meeting, MeetingParticipant, MeetingActionItem
from ..models.identity import OrganizationMember

router = APIRouter(prefix="/meetings", tags=["meetings"])


# ── Schemas ───────────────────────────────────────────────────────────────────

class MeetingCreate(BaseModel):
    title: str
    description: Optional[str] = None
    meeting_type: str = "sync"
    scheduled_at: datetime
    agenda: Optional[list[str]] = None


class MeetingResponse(BaseModel):
    id: str
    organization_id: str
    title: str
    description: Optional[str]
    meeting_type: str
    status: str
    scheduled_at: datetime
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    agenda: Optional[list[str]]
    summary: Optional[str]
    decisions: Optional[list[str]]
    created_at: datetime

    class Config:
        from_attributes = True


class ActionItemCreate(BaseModel):
    description: str
    assignee_type: str = "agent"
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class ActionItemResponse(BaseModel):
    id: str
    meeting_id: str
    description: str
    assignee_type: str
    assignee_id: Optional[str]
    status: str
    due_date: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _require_org_access(user_id: str, org_id: str, db: AsyncSession):
    result = await db.execute(
        select(OrganizationMember).where(
            and_(
                OrganizationMember.user_id == user_id,
                OrganizationMember.organization_id == org_id,
            )
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Not a member of this organization")


async def _get_meeting_or_404(meeting_id: str, org_id: str, db: AsyncSession) -> Meeting:
    result = await db.execute(
        select(Meeting).where(
            and_(Meeting.id == meeting_id, Meeting.organization_id == org_id)
        )
    )
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return m


# ── Meetings ──────────────────────────────────────────────────────────────────

@router.get("/organizations/{org_id}/meetings", response_model=list[MeetingResponse])
async def list_meetings(
    org_id: str,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    result = await db.execute(
        select(Meeting)
        .where(Meeting.organization_id == org_id)
        .order_by(Meeting.scheduled_at.desc())
        .limit(100)
    )
    return result.scalars().all()


@router.post("/organizations/{org_id}/meetings", response_model=MeetingResponse, status_code=201)
async def create_meeting(
    org_id: str,
    body: MeetingCreate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    meeting = Meeting(
        id=str(uuid.uuid4()),
        organization_id=org_id,
        title=body.title,
        description=body.description,
        meeting_type=body.meeting_type,
        status="scheduled",
        scheduled_at=body.scheduled_at,
        agenda=body.agenda or [],
    )
    db.add(meeting)
    await db.commit()
    await db.refresh(meeting)
    return meeting


@router.get("/organizations/{org_id}/meetings/{meeting_id}", response_model=MeetingResponse)
async def get_meeting(
    org_id: str,
    meeting_id: str,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    return await _get_meeting_or_404(meeting_id, org_id, db)


@router.post("/organizations/{org_id}/meetings/{meeting_id}/action-items", response_model=ActionItemResponse, status_code=201)
async def add_action_item(
    org_id: str,
    meeting_id: str,
    body: ActionItemCreate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    await _get_meeting_or_404(meeting_id, org_id, db)
    item = MeetingActionItem(
        id=str(uuid.uuid4()),
        meeting_id=meeting_id,
        description=body.description,
        assignee_type=body.assignee_type,
        assignee_id=body.assignee_id,
        status="open",
        due_date=body.due_date,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.get("/organizations/{org_id}/meetings/{meeting_id}/action-items", response_model=list[ActionItemResponse])
async def list_action_items(
    org_id: str,
    meeting_id: str,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    await _get_meeting_or_404(meeting_id, org_id, db)
    result = await db.execute(
        select(MeetingActionItem)
        .where(MeetingActionItem.meeting_id == meeting_id)
        .order_by(MeetingActionItem.created_at)
    )
    return result.scalars().all()
