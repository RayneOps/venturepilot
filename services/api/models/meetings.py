from datetime import datetime
from typing import Optional
from sqlalchemy import String, Text, Boolean, DateTime, ForeignKey, Integer, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from .base import TimestampMixin, new_uuid
from ..core.database import Base


class Meeting(Base, TimestampMixin):
    __tablename__ = "meetings"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    organization_id: Mapped[str] = mapped_column(UUID(as_uuid=False), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(50), default="scheduled")  # scheduled, in_progress, completed, cancelled
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=60)
    facilitator_agent_id: Mapped[Optional[str]] = mapped_column(UUID(as_uuid=False))
    livekit_room: Mapped[Optional[str]] = mapped_column(String(200))
    livekit_room_token: Mapped[Optional[str]] = mapped_column(String(1000))
    agenda_items: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    transcript_url: Mapped[Optional[str]] = mapped_column(String(1000))
    summary: Mapped[Optional[str]] = mapped_column(Text)
    decisions: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    created_by: Mapped[str] = mapped_column(UUID(as_uuid=False), nullable=False)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))

    participants: Mapped[list["MeetingParticipant"]] = relationship(back_populates="meeting")
    action_items: Mapped[list["MeetingActionItem"]] = relationship(back_populates="meeting")


class MeetingParticipant(Base):
    __tablename__ = "meeting_participants"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    meeting_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("meetings.id"), nullable=False, index=True)
    user_id: Mapped[Optional[str]] = mapped_column(UUID(as_uuid=False))
    agent_id: Mapped[Optional[str]] = mapped_column(UUID(as_uuid=False))
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    type: Mapped[str] = mapped_column(String(20), nullable=False)  # human, ai
    joined_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    left_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))

    meeting: Mapped["Meeting"] = relationship(back_populates="participants")


class MeetingActionItem(Base):
    __tablename__ = "meeting_action_items"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    meeting_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("meetings.id"), nullable=False, index=True)
    organization_id: Mapped[str] = mapped_column(UUID(as_uuid=False), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    assigned_agent_id: Mapped[Optional[str]] = mapped_column(UUID(as_uuid=False))
    due_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    task_id: Mapped[Optional[str]] = mapped_column(UUID(as_uuid=False))  # linked task when approved
    status: Mapped[str] = mapped_column(String(50), default="pending")  # pending, accepted, rejected
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    meeting: Mapped["Meeting"] = relationship(back_populates="action_items")
