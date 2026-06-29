"""STRIPPED"""

from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from lotus_common.auth import Identity, generate_api_key, resolve_session
from lotus_common.models import ApiKey, ApiKeyType

router = APIRouter()


# STRIPPED

class CreateKeyRequest(BaseModel):
    user_id: str = Field(..., max_length=128)
    agent_id: Optional[str] = None
    key_type: str = Field(default="agent")
    scope: list[str] = Field(default=["kb:read", "kb:write"])
    trust_level: int = Field(default=0, ge=0, le=4)
    description: Optional[str] = None
    expires_in_days: Optional[int] = Field(default=365, ge=1, le=3650)


class CreateKeyResponse(BaseModel):
    id: int
    key: str
    key_prefix: str
    user_id: str
    agent_id: Optional[str]
    key_type: str
    scope: list[str]
    expires_at: Optional[str]


class KeyListResponse(BaseModel):
    id: int
    key_prefix: str
    user_id: str
    agent_id: Optional[str]
    key_type: str
    scope: list
    is_active: bool
    description: Optional[str]
    expires_at: Optional[str]
    last_used_at: Optional[str]
    created_at: str


# STRIPPED

async def get_identity(request: Request) -> Identity:
    """STRIPPED"""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return await request.app.state.auth.authenticate(request)
    # Session cookie fallback
    session_user = resolve_session(request)
    if session_user and session_user.group == "admin":
        return Identity(
            user_id=str(session_user.user_id),
            agent_id=None,
            key_type="session",
            scope=["admin"],
            trust_level=4,
            api_key_id=0,
        )
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing Authorization header")


# STRIPPED

@router.post("", response_model=CreateKeyResponse, status_code=201)
async def create_key(
    body: CreateKeyRequest,
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    # STRIPPED
    session_user = resolve_session(request)
    is_admin = (session_user and session_user.group == "admin") or identity.has_scope("admin")
    if not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin scope required")

    raw_key, hashed, prefix = generate_api_key()

    expires_at = None
    if body.expires_in_days:
        expires_at = datetime.now(timezone.utc) + timedelta(days=body.expires_in_days)

    key_record = ApiKey(
        key_prefix=prefix,
        key_hash=hashed,
        user_id=body.user_id,
        agent_id=body.agent_id,
        key_type=body.key_type,
        scope=body.scope,
        trust_level=body.trust_level,
        description=body.description,
        expires_at=expires_at,
        created_by=identity.user_id,
    )

    async with request.app.state.session_factory() as session:
        session.add(key_record)
        await session.flush()
        key_id = key_record.id
        await session.commit()

    return CreateKeyResponse(
        id=key_id,
        key=raw_key,
        key_prefix=prefix,
        user_id=body.user_id,
        agent_id=body.agent_id,
        key_type=body.key_type,
        scope=body.scope,
        expires_at=expires_at.isoformat() if expires_at else None,
    )


@router.get("", response_model=list[KeyListResponse])
async def list_keys(
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    session_user = resolve_session(request)
    is_admin = (session_user and session_user.group == "admin") or identity.has_scope("admin")
    if not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin scope required")

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(ApiKey).order_by(ApiKey.created_at.desc())
        )
        keys = result.scalars().all()

    return [
        KeyListResponse(
            id=k.id,
            key_prefix=k.key_prefix,
            user_id=k.user_id,
            agent_id=k.agent_id,
            key_type=k.key_type,
            scope=k.scope,
            is_active=k.is_active,
            description=k.description,
            expires_at=k.expires_at.isoformat() if k.expires_at else None,
            last_used_at=k.last_used_at.isoformat() if k.last_used_at else None,
            created_at=k.created_at.isoformat(),
        )
        for k in keys
    ]


@router.post("/{key_id}/revoke")
async def revoke_key(
    key_id: int,
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    session_user = resolve_session(request)
    is_admin = (session_user and session_user.group == "admin") or identity.has_scope("admin")
    if not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin scope required")

    async with request.app.state.session_factory() as session:
        result = await session.execute(select(ApiKey).where(ApiKey.id == key_id))
        key_record = result.scalar_one_or_none()
        if key_record is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Key not found")

        key_record.is_active = False
        await session.commit()

    return {"status": "revoked", "id": key_id}


@router.delete("/{key_id}")
async def delete_key(
    key_id: int,
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    session_user = resolve_session(request)
    is_admin = (session_user and session_user.group == "admin") or identity.has_scope("admin")
    if not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin scope required")

    async with request.app.state.session_factory() as session:
        result = await session.execute(select(ApiKey).where(ApiKey.id == key_id))
        key_record = result.scalar_one_or_none()
        if key_record is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Key not found")

        await session.delete(key_record)
        await session.commit()

    return {"status": "deleted", "id": key_id}
