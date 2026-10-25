from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel

from ..core.database import get_db
from ..core.security import require_org_member
from ..models.governance import Approval, AuditEvent

router = APIRouter(prefix="/approvals", tags=["approvals"])


class ApprovalDecision(BaseModel):
    approved: bool
    rejection_reason: Optional[str] = None


@router.get("/")
async def list_approvals(
    org_id: str = Query(...),
    status: Optional[str] = None,
    limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    q = select(Approval).where(Approval.organization_id == org_id)
    if status:
        q = q.where(Approval.status == status)
    else:
        q = q.where(Approval.status.in_(["pending", "approved", "rejected"]))
    q = q.order_by(Approval.created_at.desc()).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/{approval_id}/decide")
async def decide_approval(
    approval_id: str,
    org_id: str = Query(...),
    decision: ApprovalDecision = ...,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Approval).where(Approval.id == approval_id))
    approval = result.scalar_one_or_none()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    if approval.organization_id != org_id:
        raise HTTPException(status_code=403, detail="Access denied")
    if approval.status != "pending":
        raise HTTPException(status_code=400, detail=f"Approval already {approval.status}")

    now = datetime.now(timezone.utc)
    if approval.expires_at < now:
        approval.status = "expired"
        await db.commit()
        raise HTTPException(status_code=400, detail="Approval has expired")

    approval.status = "approved" if decision.approved else "rejected"
    approval.reviewed_by = user["id"]
    approval.reviewed_at = now
    if not decision.approved:
        approval.rejection_reason = decision.rejection_reason

    # Audit log
    audit = AuditEvent(
        organization_id=org_id,
        actor_type="user",
        actor_id=user["id"],
        actor_name=user.get("metadata", {}).get("display_name", "Founder"),
        event_type="approval_decided",
        resource_type="approval",
        resource_id=approval_id,
        description=f"Approval {approval.status}: {approval.operation_description}",
        created_at=now,
    )
    db.add(audit)
    await db.commit()
    await db.refresh(approval)
    return approval
