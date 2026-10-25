from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from fastapi import HTTPException, Depends, Query, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession
from supabase import create_client, Client
from .config import settings
from .database import get_db
from ..models.identity import OrganizationMember

bearer_scheme = HTTPBearer()


def get_supabase_client() -> Client:
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    """Validate Supabase JWT and return user data."""
    token = credentials.credentials
    try:
        supabase = get_supabase_client()
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )
        return {
            "id": user_response.user.id,
            "email": user_response.user.email,
            "metadata": user_response.user.user_metadata or {},
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )


async def require_org_member(
    org_id: str = Query(...),
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Verify the authenticated user is actually a member of the org_id they
    are requesting, by querying the organization_members table.

    This is a FastAPI dependency: add it (in place of `get_current_user`) to
    any endpoint that accepts `org_id` as a query parameter, following the
    same pattern already used by `routers/chat.py` (`_require_org_access`)
    and `routers/meetings.py` (`_require_org_access`). Without this check, a
    client-supplied `org_id` is trusted on faith, letting any authenticated
    user read or write another organization's data simply by changing the
    query parameter.
    """
    result = await db.execute(
        select(OrganizationMember).where(
            and_(
                OrganizationMember.user_id == user["id"],
                OrganizationMember.organization_id == org_id,
            )
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Not a member of this organization")
    return user
