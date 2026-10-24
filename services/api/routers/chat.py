"""Chat channels and messages router."""
import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel

from ..core.database import get_db
from ..core.security import get_current_user
from ..models.communication import Channel, Message
from ..models.identity import OrganizationMember

router = APIRouter(prefix="/chat", tags=["chat"])


def _require_org(user_id: str, org_id: str):
    return {"user_id": user_id, "organization_id": org_id}


# ── Schemas ───────────────────────────────────────────────────────────────────

class ChannelCreate(BaseModel):
    name: str
    description: Optional[str] = None
    channel_type: str = "text"


class ChannelResponse(BaseModel):
    id: str
    organization_id: str
    name: str
    description: Optional[str]
    channel_type: str
    created_at: datetime

    class Config:
        from_attributes = True


class MessageCreate(BaseModel):
    content: str
    message_type: str = "text"
    parent_message_id: Optional[str] = None


class MessageResponse(BaseModel):
    id: str
    channel_id: str
    sender_type: str
    sender_id: str
    content: str
    message_type: str
    parent_message_id: Optional[str]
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


async def _get_channel_or_404(channel_id: str, org_id: str, db: AsyncSession) -> Channel:
    result = await db.execute(
        select(Channel).where(
            and_(Channel.id == channel_id, Channel.organization_id == org_id)
        )
    )
    ch = result.scalar_one_or_none()
    if not ch:
        raise HTTPException(status_code=404, detail="Channel not found")
    return ch


# ── Channels ──────────────────────────────────────────────────────────────────

@router.get("/organizations/{org_id}/channels", response_model=list[ChannelResponse])
async def list_channels(
    org_id: str,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    result = await db.execute(
        select(Channel)
        .where(Channel.organization_id == org_id)
        .order_by(Channel.name)
    )
    return result.scalars().all()


@router.post("/organizations/{org_id}/channels", response_model=ChannelResponse, status_code=201)
async def create_channel(
    org_id: str,
    body: ChannelCreate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    channel = Channel(
        id=str(uuid.uuid4()),
        organization_id=org_id,
        name=body.name,
        description=body.description,
        channel_type=body.channel_type,
    )
    db.add(channel)
    await db.commit()
    await db.refresh(channel)
    return channel


# ── Messages ──────────────────────────────────────────────────────────────────

@router.get("/organizations/{org_id}/channels/{channel_id}/messages", response_model=list[MessageResponse])
async def list_messages(
    org_id: str,
    channel_id: str,
    limit: int = Query(50, le=200),
    before: Optional[str] = None,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    await _get_channel_or_404(channel_id, org_id, db)

    query = select(Message).where(Message.channel_id == channel_id)
    if before:
        query = query.where(Message.id < before)
    query = query.order_by(Message.created_at.desc()).limit(limit)

    result = await db.execute(query)
    messages = result.scalars().all()
    return list(reversed(messages))


@router.post("/organizations/{org_id}/channels/{channel_id}/messages", response_model=MessageResponse, status_code=201)
async def send_message(
    org_id: str,
    channel_id: str,
    body: MessageCreate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _require_org_access(current_user.id, org_id, db)
    await _get_channel_or_404(channel_id, org_id, db)

    msg = Message(
        id=str(uuid.uuid4()),
        channel_id=channel_id,
        sender_type="user",
        sender_id=current_user.id,
        content=body.content,
        message_type=body.message_type,
        parent_message_id=body.parent_message_id,
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return msg
