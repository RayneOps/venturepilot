from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    priority: str = "medium"
    assigned_agent_id: Optional[str] = None
    project_id: Optional[str] = None
    due_date: Optional[datetime] = None
    instructions: Optional[str] = None
    expected_output: Optional[str] = None
    budget_usd: Optional[float] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = None
    priority: Optional[str] = None
    assigned_agent_id: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[datetime] = None
    instructions: Optional[str] = None


class DeliverableResponse(BaseModel):
    id: str
    task_id: str
    title: str
    type: str
    content: Optional[str]
    file_url: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class TaskRunResponse(BaseModel):
    id: str
    task_id: str
    agent_id: str
    status: str
    started_at: datetime
    ended_at: Optional[datetime]
    model_used: Optional[str]
    input_tokens: int
    output_tokens: int
    estimated_cost_usd: float
    tool_calls: int
    error: Optional[str]
    output_summary: Optional[str]

    class Config:
        from_attributes = True


class TaskResponse(BaseModel):
    id: str
    organization_id: str
    title: str
    description: Optional[str]
    status: str
    priority: str
    assigned_agent_id: Optional[str]
    project_id: Optional[str]
    due_date: Optional[datetime]
    completed_at: Optional[datetime]
    created_by: str
    created_at: datetime
    updated_at: datetime
    run_count: int
    deliverables: list[DeliverableResponse] = []

    class Config:
        from_attributes = True
