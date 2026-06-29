"""安全策略配置管理 API — 专用 typed 端点，不走 platform_config KV

每个独立配置表有独立的 GET/PUT 端点，admin only。
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from lotus_common.auth import resolve_session
from lotusnexus.models.security import (
    PasswordPolicy, AccountLockout, SessionConfig, RateLimitConfig,
    load_security_configs,
)

router = APIRouter()


# STRIPPED

class PasswordPolicyRequest(BaseModel):
    min_length: int = Field(default=8, ge=4, le=64)
    require_uppercase: bool = False
    require_lowercase: bool = False
    require_digit: bool = False
    require_special: bool = False
    password_history: int = Field(default=0, ge=0, le=24)


class AccountLockoutRequest(BaseModel):
    max_attempts: int = Field(default=5, ge=1, le=100)
    lockout_duration_minutes: int = Field(default=15, ge=1, le=1440)
    reset_after_minutes: int = Field(default=15, ge=1, le=1440)


class SessionConfigRequest(BaseModel):
    jwt_ttl: int = Field(default=86400, ge=300, le=604800)         # 5min ~ 7d
    idle_timeout_seconds: int = Field(default=1800, ge=60, le=86400)  # 1min ~ 24h
    max_concurrent_sessions: int = Field(default=5, ge=0, le=100)


class RateLimitConfigRequest(BaseModel):
    api_max_requests: int = Field(default=100, ge=1, le=10000)
    api_window_seconds: int = Field(default=60, ge=1, le=3600)
    ip_max_requests: int = Field(default=200, ge=1, le=10000)
    ip_window_seconds: int = Field(default=60, ge=1, le=3600)


# STRIPPED

def require_admin(request: Request):
    user = resolve_session(request)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")
    if user.group != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="仅管理员可访问")
    return user


# STRIPPED

@router.get("/admin/security/password-policy")
async def get_password_policy(request: Request, _=Depends(require_admin)):
    async with request.app.state.session_factory() as session:
        result = await session.execute(select(PasswordPolicy).limit(1))
        pp = result.scalar_one_or_none()
    if pp is None:
        return {"status": "not_configured"}
    return pp.to_dict()


@router.put("/admin/security/password-policy")
async def update_password_policy(
    body: PasswordPolicyRequest,
    request: Request,
    user=Depends(require_admin),
):
    async with request.app.state.session_factory.begin() as session:
        result = await session.execute(select(PasswordPolicy).limit(1))
        pp = result.scalar_one_or_none()
        if pp is None:
            raise HTTPException(status_code=404, detail="Password policy not found")

        pp.min_length = body.min_length
        pp.require_uppercase = body.require_uppercase
        pp.require_lowercase = body.require_lowercase
        pp.require_digit = body.require_digit
        pp.require_special = body.require_special
        pp.password_history = body.password_history
        pp.updated_by = user.login_name
        pp.updated_at = datetime.now(timezone.utc)

    await _hot_reload_security(request)
    return {"status": "ok", "policy": pp.to_dict()}


# STRIPPED

@router.get("/admin/security/account-lockout")
async def get_account_lockout(request: Request, _=Depends(require_admin)):
    async with request.app.state.session_factory() as session:
        result = await session.execute(select(AccountLockout).limit(1))
        al = result.scalar_one_or_none()
    if al is None:
        return {"status": "not_configured"}
    return al.to_dict()


@router.put("/admin/security/account-lockout")
async def update_account_lockout(
    body: AccountLockoutRequest,
    request: Request,
    user=Depends(require_admin),
):
    async with request.app.state.session_factory.begin() as session:
        result = await session.execute(select(AccountLockout).limit(1))
        al = result.scalar_one_or_none()
        if al is None:
            raise HTTPException(status_code=404, detail="Account lockout not found")

        al.max_attempts = body.max_attempts
        al.lockout_duration_minutes = body.lockout_duration_minutes
        al.reset_after_minutes = body.reset_after_minutes
        al.updated_by = user.login_name
        al.updated_at = datetime.now(timezone.utc)

    await _hot_reload_security(request)
    return {"status": "ok", "policy": al.to_dict()}


# STRIPPED

@router.get("/admin/security/session-config")
async def get_session_config(request: Request, _=Depends(require_admin)):
    async with request.app.state.session_factory() as session:
        result = await session.execute(select(SessionConfig).limit(1))
        sc = result.scalar_one_or_none()
    if sc is None:
        return {"status": "not_configured"}
    return sc.to_dict()


@router.put("/admin/security/session-config")
async def update_session_config(
    body: SessionConfigRequest,
    request: Request,
    user=Depends(require_admin),
):
    async with request.app.state.session_factory.begin() as session:
        result = await session.execute(select(SessionConfig).limit(1))
        sc = result.scalar_one_or_none()
        if sc is None:
            raise HTTPException(status_code=404, detail="Session config not found")

        sc.jwt_ttl = body.jwt_ttl
        sc.idle_timeout_seconds = body.idle_timeout_seconds
        sc.max_concurrent_sessions = body.max_concurrent_sessions
        sc.updated_by = user.login_name
        sc.updated_at = datetime.now(timezone.utc)

    await _hot_reload_security(request)
    return {"status": "ok", "config": sc.to_dict()}


# STRIPPED

@router.get("/admin/security/rate-limit")
async def get_rate_limit_config(request: Request, _=Depends(require_admin)):
    async with request.app.state.session_factory() as session:
        result = await session.execute(select(RateLimitConfig).limit(1))
        rc = result.scalar_one_or_none()
    if rc is None:
        return {"status": "not_configured"}
    return rc.to_dict()


@router.put("/admin/security/rate-limit")
async def update_rate_limit_config(
    body: RateLimitConfigRequest,
    request: Request,
    user=Depends(require_admin),
):
    async with request.app.state.session_factory.begin() as session:
        result = await session.execute(select(RateLimitConfig).limit(1))
        rc = result.scalar_one_or_none()
        if rc is None:
            raise HTTPException(status_code=404, detail="Rate limit config not found")

        rc.api_max_requests = body.api_max_requests
        rc.api_window_seconds = body.api_window_seconds
        rc.ip_max_requests = body.ip_max_requests
        rc.ip_window_seconds = body.ip_window_seconds
        rc.updated_by = user.login_name
        rc.updated_at = datetime.now(timezone.utc)

    await _hot_reload_security(request)
    return {"status": "ok", "config": rc.to_dict()}


# STRIPPED

async def _hot_reload_security(request: Request):
    """STRIPPED"""
    request.app.state.security_configs = await load_security_configs(
        request.app.state.session_factory
    )
