from typing import Optional
from pydantic import BaseModel
from datetime import datetime


class AgentEnableRequest(BaseModel):
    is_enabled: bool


class AgentConfigUpdate(BaseModel):
    model_settings: Optional[dict] = None
    system_prompt_override: Optional[str] = None
    tool_allowlist: Optional[list[str]] = None
    budget_usd_per_month: Optional[float] = None


class AgentResponse(BaseModel):
    id: str
    organization_id: str
    role: str
    name: str
    is_enabled: bool
    model_settings: Optional[dict]
    tool_allowlist: Optional[list]
    budget_usd_per_month: Optional[float]
    created_at: datetime

    class Config:
        from_attributes = True
