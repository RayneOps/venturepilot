from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
from datetime import datetime, timezone

from ..core.database import get_db
from ..core.security import require_org_member
from ..models.tasks import Task, TaskRun, TaskEvent, Deliverable
from ..schemas.tasks import TaskCreate, TaskUpdate, TaskResponse, TaskRunResponse, DeliverableResponse

router = APIRouter(prefix="/tasks", tags=["tasks"])


def require_org_access(task: Task, user: dict, org_id: str) -> None:
    if task.organization_id != org_id:
        raise HTTPException(status_code=403, detail="Access denied")


@router.get("/", response_model=list[TaskResponse])
async def list_tasks(
    org_id: str = Query(...),
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_agent_id: Optional[str] = None,
    limit: int = Query(50, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    q = select(Task).where(
        Task.organization_id == org_id,
        Task.deleted_at.is_(None),
    )
    if status:
        q = q.where(Task.status == status)
    if priority:
        q = q.where(Task.priority == priority)
    if assigned_agent_id:
        q = q.where(Task.assigned_agent_id == assigned_agent_id)
    q = q.order_by(Task.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    org_id: str = Query(...),
    payload: TaskCreate = ...,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    task = Task(
        organization_id=org_id,
        created_by=user["id"],
        **payload.model_dump(exclude_none=True),
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)

    # Log audit event
    event = TaskEvent(
        task_id=task.id,
        organization_id=org_id,
        event_type="task_created",
        message=f"Task created: {task.title}",
        created_at=datetime.now(timezone.utc),
    )
    db.add(event)
    await db.commit()

    return task


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: str,
    org_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    require_org_access(task, user, org_id)
    return task


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: str,
    org_id: str = Query(...),
    payload: TaskUpdate = ...,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    require_org_access(task, user, org_id)

    for key, val in payload.model_dump(exclude_none=True).items():
        setattr(task, key, val)

    if payload.status == "completed" and not task.completed_at:
        task.completed_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_task(
    task_id: str,
    org_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    require_org_access(task, user, org_id)

    if task.status in ("completed", "cancelled"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel task with status: {task.status}")

    task.status = "cancelled"
    task.deleted_at = datetime.now(timezone.utc)
    await db.commit()


@router.get("/{task_id}/runs", response_model=list[TaskRunResponse])
async def get_task_runs(
    task_id: str,
    org_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    require_org_access(task, user, org_id)

    runs_result = await db.execute(
        select(TaskRun)
        .where(TaskRun.task_id == task_id)
        .order_by(TaskRun.started_at.desc())
    )
    return runs_result.scalars().all()


@router.get("/{task_id}/deliverables", response_model=list[DeliverableResponse])
async def get_deliverables(
    task_id: str,
    org_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    require_org_access(task, user, org_id)

    deliverables_result = await db.execute(
        select(Deliverable)
        .where(Deliverable.task_id == task_id)
        .order_by(Deliverable.created_at.desc())
    )
    return deliverables_result.scalars().all()
