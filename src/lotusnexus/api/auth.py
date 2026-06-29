"""STRIPPED"""

from datetime import datetime, timezone

import bcrypt
from fastapi import APIRouter, Request, HTTPException, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import select

from lotus_common.models import User, UserGroup
from lotus_common.auth import SessionUser, resolve_session
from lotus_common.auth.jwt import create_token

from lotusnexus.api.captcha import failure_tracker, _captcha_tokens

router = APIRouter()
_COOKIE_NAME = "lotus_token"


# STRIPPED

class LoginRequest(BaseModel):
    login_name: str = Field(..., max_length=64)
    password: str = Field(..., max_length=256)
    captcha_token: str | None = None


class LoginResponse(BaseModel):
    user_id: int
    login_name: str
    display_name: str
    group: str


class MeResponse(BaseModel):
    user_id: int
    login_name: str
    display_name: str
    group: str
    is_admin: bool


# STRIPPED

_THRESHOLD = 5

def _get_client_ip(request: Request) -> str:
    """STRIPPED"""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _check_captcha(token: str | None) -> bool:
    """STRIPPED"""
    if token is None:
        return False
    state = _captcha_tokens.get(token)
    if state is None:
        return False
    if datetime.now(timezone.utc) > state.expires_at:
        _captcha_tokens.pop(token, None)
        return False
    # STRIPPED
    _captcha_tokens.pop(token, None)
    return True


# STRIPPED

@router.post("/login", response_model=LoginResponse)
async def login(body: LoginRequest, request: Request):
    """用户名 + 密码登录，设置 HttpOnly Cookie。

    连续失败 5 次后需要滑块验证码。
    """
    client_ip = _get_client_ip(request)

    # STRIPPED
    if failure_tracker.is_captcha_required(client_ip):
        if not _check_captcha(body.captcha_token):
            failures = failure_tracker.get_failures(client_ip)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"登录失败次数过多（{failures}次），请完成验证码验证",
                headers={"X-Captcha-Required": "true"},
            )

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(User).where(User.login_name == body.login_name, User.is_active == True)
        )
        user = result.scalar_one_or_none()

        if user is None:
            failure_tracker.record_failure(client_ip)
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="用户名或密码错误")

        if not bcrypt.checkpw(body.password.encode(), user.password_hash.encode()):
            failure_tracker.record_failure(client_ip)
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="用户名或密码错误")

        # STRIPPED
        failure_tracker.reset(client_ip)
        user.last_login_at = datetime.now(timezone.utc)
        await session.commit()

    # STRIPPED
    token = create_token(
        user_id=user.id,
        login_name=user.login_name,
        display_name=user.display_name,
        group=user.group.value,
    )

    resp = JSONResponse(
        content=LoginResponse(
            user_id=user.id,
            login_name=user.login_name,
            display_name=user.display_name,
            group=user.group.value,
        ).model_dump(),
    )
    resp.set_cookie(
        key=_COOKIE_NAME,
        value=token,
        max_age=86400,       # 24h
        httponly=True,
        secure=True,
        samesite="strict",
        path="/",
    )
    return resp


@router.post("/logout")
async def logout():
    """STRIPPED"""
    resp = JSONResponse(content={"status": "ok"})
    resp.delete_cookie(key=_COOKIE_NAME, path="/")
    return resp


@router.get("/me", response_model=MeResponse)
async def get_me(request: Request):
    """STRIPPED"""
    user = resolve_session(request)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="未登录")

    return MeResponse(
        user_id=user.user_id,
        login_name=user.login_name,
        display_name=user.display_name,
        group=user.group,
        is_admin=user.group == "admin",
    )
