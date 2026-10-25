from datetime import datetime
from typing import Optional
from sqlalchemy import String, Text, Boolean, DateTime, ForeignKey, Float, JSON, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID
from .base import TimestampMixin, new_uuid
from ..core.database import Base


class OrganizationAgent(Base, TimestampMixin):
    __tablename__ = "organization_agents"
    __table_args__ = (UniqueConstraint("organization_id", "role"),)

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    organization_id: Mapped[str] = mapped_column(UUID(as_uuid=False), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(100), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    system_prompt_override: Mapped[Optional[str]] = mapped_column(Text)
    model_settings: Mapped[Optional[dict]] = mapped_column("model_config", JSON)  # provider, model, temperature, max_tokens
    tool_allowlist: Mapped[Optional[list]] = mapped_column(JSON)
    budget_usd_per_month: Mapped[Optional[float]] = mapped_column(Float)
    escalation_rules: Mapped[Optional[dict]] = mapped_column(JSON)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class AgentMemory(Base, TimestampMixin):
    __tablename__ = "agent_memories"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    organization_id: Mapped[str] = mapped_column(UUID(as_uuid=False), nullable=False, index=True)
    agent_id: Mapped[str] = mapped_column(UUID(as_uuid=False), nullable=False, index=True)
    memory_type: Mapped[str] = mapped_column(String(50), nullable=False)  # company, execution, conversation
    content: Mapped[str] = mapped_column(Text, nullable=False)
    source: Mapped[Optional[str]] = mapped_column(String(200))  # task_id, message_id, etc.
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    metadata: Mapped[Optional[dict]] = mapped_column(JSON)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
