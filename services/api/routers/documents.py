from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from typing import Optional
import os
import uuid

from ..core.database import get_db
from ..core.security import require_org_member
from ..core.config import settings
from ..models.documents import Document

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_EXTENSIONS = {
    "pdf", "docx", "doc", "txt", "md",
    "csv", "xlsx", "xls",
    "png", "jpg", "jpeg", "gif", "webp",
}
MAX_SIZE_BYTES = settings.max_upload_size_mb * 1024 * 1024


@router.get("/")
async def list_documents(
    org_id: str = Query(...),
    folder: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = Query(50, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    q = select(Document).where(
        Document.organization_id == org_id,
        Document.deleted_at.is_(None),
    )
    if folder:
        q = q.where(Document.folder == folder)
    if status:
        q = q.where(Document.status == status)
    q = q.order_by(Document.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/upload")
async def upload_document(
    org_id: str = Query(...),
    file: UploadFile = File(...),
    folder: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    # Validate extension
    ext = os.path.splitext(file.filename or "")[1].lstrip(".").lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type .{ext} not allowed")

    # Read and validate size
    content = await file.read()
    if len(content) > MAX_SIZE_BYTES:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.max_upload_size_mb} MB limit")

    # Upload to Supabase Storage
    try:
        from supabase import create_client
        supabase = create_client(settings.supabase_url, settings.supabase_service_role_key)
        storage_path = f"{org_id}/{uuid.uuid4()}/{file.filename}"
        supabase.storage.from_(settings.storage_bucket_documents).upload(
            storage_path,
            content,
            file_options={"content-type": file.content_type or "application/octet-stream"},
        )
        file_url = supabase.storage.from_(settings.storage_bucket_documents).get_public_url(storage_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Storage upload failed: {str(e)}")

    doc = Document(
        organization_id=org_id,
        name=file.filename or "unknown",
        description=description,
        file_type=ext,
        file_size=len(content),
        file_url=file_url,
        storage_path=storage_path,
        folder=folder,
        created_by=user["id"],
        status="uploaded",
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    # Queue document processing job
    # (handled by worker service)

    return doc


@router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: str,
    org_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(require_org_member),
):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc or doc.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Document not found")
    doc.deleted_at = datetime.now(timezone.utc)
    await db.commit()
