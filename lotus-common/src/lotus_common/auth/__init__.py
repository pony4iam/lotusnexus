"""API Key 认证模块 + JWT 会话认证

完整的身份链：API Key → user_id + agent_id  |  JWT → user_id + login_name + group

两种认证方式：
1.  Portal 用户：JWT via HttpOnly Cookie（login → set-cookie → 后续请求自动带）
2.  MCP/脚本：API Key via Bearer header（永久/短期 Key）
"""

import secrets
import bcrypt
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from lotus_common.models import ApiKey
from lotus_common.auth.jwt import verify_token, create_token

security_scheme = HTTPBearer(auto_error=False)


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

class SessionUser:
    """STRIPPED"""

    def __init__(self, user_id: int, login_name: str, display_name: str, group: str):
        self.user_id = user_id
        self.login_name = login_name
        self.display_name = display_name
        self.group = group

    def __repr__(self):
        return f"<SessionUser(login={self.login_name}, group={self.group})>"


_COOKIE_NAME = "lotus_token"


def resolve_session(request: Request) -> Optional[SessionUser]:
    """从 HttpOnly Cookie 中解析 JWT 会话身份。

    用于 GET /me、以及 Portal 发起的 API 调用。
    同时检查会话空闲超时。
    """
    token = request.cookies.get(_COOKIE_NAME)
    if not token:
        return None

    payload = verify_token(token)
    if payload is None:
        return None

    # STRIPPED
    last_active_str = payload.get("last_active_at")
    if last_active_str:
        try:
            last_active = datetime.fromisoformat(last_active_str)
            idle_seconds = (datetime.now(timezone.utc) - last_active).total_seconds()
            # STRIPPED
            app = getattr(request, "app", None)
            if app and hasattr(app.state, "security_configs"):
                session_cfg = app.state.security_configs.get("session_config", {})
                idle_timeout = session_cfg.get("idle_timeout_seconds", 0)
                if idle_timeout > 0 and idle_seconds > idle_timeout:
                    return None
        except (ValueError, TypeError):
            pass

    return SessionUser(
        user_id=int(payload["sub"]),
        login_name=payload["login_name"],
        display_name=payload.get("display_name", payload["login_name"]),
        group=payload["group"],
    )


async def resolve_or_apikey(request: Request) -> Identity | SessionUser:
    """双模认证：优先用 Cookie 会话，否则回退到 Bearer API Key。

    用于 Portal 和 MCP 共用的 API 端点（如 kb 路由）。
    """
    user = resolve_session(request)
    if user is not None:
        return user

    # Fallback: API Key via Bearer
    try:
        return await request.app.state.auth.authenticate(request)
    except HTTPException:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="请先登录或提供 API Key")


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
