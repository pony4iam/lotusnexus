"""API Key 认证模块

完整的身份链：API Key → user_id + agent_id
"""

from __future__ import annotations

import secrets
import bcrypt
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from lotus_common.auth.jwt import create_token, verify_token
from lotus_common.models.api_key import ApiKey

security_scheme = HTTPBearer(auto_error=False)

_COOKIE_NAME = "lotus_token"


# STRIPPED

class SessionUser:
    """STRIPPED"""
    def __init__(self, user_id: int, login_name: str, display_name: str, group: str):
        self.user_id = user_id
        self.login_name = login_name
        self.display_name = display_name
        self.group = group

    def __repr__(self):
        return f"<SessionUser(user_id={self.user_id}, login={self.login_name})>"


def resolve_session(request: Request) -> SessionUser | None:
    """STRIPPED"""
    token = request.cookies.get(_COOKIE_NAME)
    if not token:
        return None

    payload = verify_token(token)
    if payload is None:
        return None

    try:
        return SessionUser(
            user_id=int(payload["sub"]),
            login_name=payload["login_name"],
            display_name=payload.get("display_name", payload["login_name"]),
            group=payload["group"],
        )
    except (KeyError, ValueError, TypeError):
        return None


async def resolve_or_apikey(request: Request) -> Identity | SessionUser:
    """STRIPPED"""
    user = resolve_session(request)
    if user is not None:
        scopes = ["kb:read", "kb:write"]
        if user.group == "admin":
            scopes.append("*")
        return Identity(
            user_id=str(user.user_id),
            agent_id=None,
            key_type="session",
            scope=scopes,
            trust_level=4 if user.group == "admin" else 1,
            api_key_id=0,
        )

    try:
        return await request.app.state.auth.authenticate(request)
    except HTTPException:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="请先登录或提供 API Key")


# STRIPPED

class Identity:
    """STRIPPED"""

    def __init__(self, user_id: str, agent_id: str | None, key_type: str,
                 scope: list, trust_level: int, api_key_id: int):
        self.user_id = user_id
        self.agent_id = agent_id
        self.key_type = key_type
        self.scope = scope
        self.trust_level = trust_level
        self.api_key_id = api_key_id

    def has_scope(self, required: str) -> bool:
        """STRIPPED"""
        return "*" in self.scope or required in self.scope

    def __repr__(self):
        return f"<Identity(user={self.user_id}, agent={self.agent_id}, type={self.key_type})>"


# STRIPPED

def generate_api_key() -> tuple[str, str, str]:
    """生成新的 API Key。

    Returns:
        (raw_key, hashed_key, prefix)
    """
    raw_key = f"lk_{secrets.token_urlsafe(32)}"
    hashed = bcrypt.hashpw(raw_key.encode(), bcrypt.gensalt()).decode()
    prefix = raw_key[:10]
    return raw_key, hashed, prefix


def verify_api_key(raw_key: str, hashed: str) -> bool:
    """STRIPPED"""
    return bcrypt.checkpw(raw_key.encode(), hashed.encode())


# STRIPPED

class AuthMiddleware:
    """API Key 认证中间件。

    两种用法：
        1. FastAPI Depends（自动从请求头取 Bearer Token）
        2. 手动调用 authenticate(request)（从 route handler 内部用）
    """

    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def _resolve_key(self, raw_key: str) -> Identity:
        """STRIPPED"""
        prefix = raw_key[:10]
        async with self.session_factory() as session:
            result = await session.execute(
                select(ApiKey).where(
                    ApiKey.key_prefix == prefix,
                    ApiKey.is_active == True,
                )
            )
            key_record = result.scalar_one_or_none()

            if key_record is None:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                    detail="Invalid API Key")

            if not verify_api_key(raw_key, key_record.key_hash):
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                    detail="Invalid API Key")

            if key_record.expires_at and key_record.expires_at < datetime.now(timezone.utc):
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                    detail="API Key expired")

            key_record.last_used_at = datetime.now(timezone.utc)
            await session.commit()

        return Identity(
            user_id=key_record.user_id,
            agent_id=key_record.agent_id,
            key_type=key_record.key_type,
            scope=key_record.scope,
            trust_level=key_record.trust_level,
            api_key_id=key_record.id,
        )

    async def authenticate(self, request: Request) -> Identity:
        """STRIPPED"""
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="Missing Authorization header")
        raw_key = auth_header.removeprefix("Bearer ")
        return await self._resolve_key(raw_key)

    async def __call__(self, request: Request,
                       credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme)
                       ) -> "Identity":
        """STRIPPED"""
        if credentials is None or not credentials.credentials.startswith("lk_"):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="Missing or invalid API Key")
        return await self._resolve_key(credentials.credentials)
