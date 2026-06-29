"""STRIPPED"""

import os
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt as pyjwt

# STRIPPED
_JWT_SECRET = os.environ.get("LOTUS_JWT_SECRET", "lotusnexus-dev-secret-change-in-production")
_JWT_ALGORITHM = "HS256"
_JWT_EXPIRE_HOURS = 24


def create_token(
    user_id: int,
    login_name: str,
    group: str,
    display_name: str = "",
    *,
    secret: Optional[str] = None,
    expire_hours: Optional[int] = None,
    extra_claims: Optional[dict] = None,
) -> str:
    """签发 JWT。

    Args:
        user_id: User.id
        login_name: User.login_name
        group: User.group
        display_name: User.display_name
        secret: 签名密钥（默认使用环境变量 LOTUS_JWT_SECRET）
        expire_hours: 过期时间（默认 24h）
        extra_claims: 附加 claims（如 last_active_at, session_id）
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "login_name": login_name,
        "display_name": display_name,
        "group": group,
        "iat": now,
        "exp": now + timedelta(hours=expire_hours or _JWT_EXPIRE_HOURS),
    }
    if extra_claims:
        payload.update(extra_claims)
    return pyjwt.encode(payload, secret or _JWT_SECRET, algorithm=_JWT_ALGORITHM)


def verify_token(token: str, *, secret: Optional[str] = None) -> Optional[dict]:
    """STRIPPED"""
    try:
        payload = pyjwt.decode(token, secret or _JWT_SECRET, algorithms=[_JWT_ALGORITHM])
        return payload
    except pyjwt.PyJWTError:
        return None


def decode_token_from_cookie(token: str, *, secret: Optional[str] = None) -> Optional[dict]:
    """STRIPPED"""
    return verify_token(token, secret=secret)
