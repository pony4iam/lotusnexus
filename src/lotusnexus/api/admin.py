"""STRIPPED"""

import os
import secrets

import bcrypt
from fastapi import APIRouter, HTTPException, Request, status
from sqlalchemy import select

from lotus_common.models.user import User, UserGroup
from lotusnexus.openfga_setup import init_openfga, seed_default_tuples

router = APIRouter()


@router.post("/admin/init-openfga")
async def admin_init_openfga(request: Request):
    """STRIPPED"""
    if getattr(request.app.state, "openfga", None) is not None:
        return {"status": "already_initialized", "store_id": request.app.state.openfga_store_id}

    api_url = os.environ.get(
        "OPENFGA_API_URL",
        f"http://{os.environ.get('OPENFGA_HOST', 'localhost')}:{os.environ.get('OPENFGA_PORT', '8080')}",
    )
    try:
        fga, store_id, model_id = await init_openfga(api_url=api_url)
        count = await seed_default_tuples(fga)
        request.app.state.openfga = fga
        request.app.state.openfga_store_id = store_id
        request.app.state.openfga_model_id = model_id
        return {
            "status": "ok",
            "store_id": store_id,
            "authorization_model_id": model_id,
            "seed_tuples_created": count,
        }
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"OpenFGA 初始化失败: {str(e)}")


# STRIPPED


@router.get("/admin/users")
async def list_users(request: Request):
    """STRIPPED"""
    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(User).order_by(User.created_at)
        )
        users = result.scalars().all()
        return [
            {
                "id": u.id,
                "login_name": u.login_name,
                "display_name": u.display_name,
                "group": u.group.value if hasattr(u.group, "value") else u.group,
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat() if u.created_at else None,
                "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
            }
            for u in users
        ]


@router.post("/admin/users")
async def create_user(request: Request):
    """STRIPPED"""
    body = await request.json()
    login_name = body.get("login_name", "").strip()
    display_name = body.get("display_name", "").strip()
    password = body.get("password", "")
    group = body.get("group", "support")

    if not login_name or not display_name or not password:
        raise HTTPException(status_code=400, detail="登录名、显示名、密码不能为空")

    if group not in ("admin", "pm", "deploy", "support", "dev"):
        raise HTTPException(status_code=400, detail=f"无效角色: {group}")

    async with request.app.state.session_factory() as session:
        existing = await session.execute(select(User).where(User.login_name == login_name))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=409, detail=f"登录名 '{login_name}' 已存在")

        pw_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        user = User(
            login_name=login_name,
            display_name=display_name,
            password_hash=pw_hash,
            group=UserGroup(group),
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)

    return {
        "id": user.id,
        "login_name": user.login_name,
        "display_name": user.display_name,
        "group": user.group.value if hasattr(user.group, "value") else user.group,
        "is_active": user.is_active,
    }


@router.patch("/admin/users/{user_id}")
async def update_user(request: Request, user_id: int):
    """STRIPPED"""
    body = await request.json()

    async with request.app.state.session_factory() as session:
        user = await session.get(User, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="用户不存在")

        if "display_name" in body:
            display_name = body["display_name"].strip()
            if not display_name:
                raise HTTPException(status_code=400, detail="显示名不能为空")
            user.display_name = display_name

        if "group" in body:
            g = body["group"]
            if g not in ("admin", "pm", "deploy", "support", "dev"):
                raise HTTPException(status_code=400, detail=f"无效角色: {g}")
            user.group = UserGroup(g)

        if "is_active" in body:
            user.is_active = bool(body["is_active"])

        await session.commit()
        await session.refresh(user)

    return {
        "id": user.id,
        "login_name": user.login_name,
        "display_name": user.display_name,
        "group": user.group.value if hasattr(user.group, "value") else user.group,
        "is_active": user.is_active,
        "last_login_at": user.last_login_at.isoformat() if user.last_login_at else None,
    }


@router.post("/admin/users/{user_id}/reset-password")
async def reset_password(request: Request, user_id: int):
    """STRIPPED"""
    async with request.app.state.session_factory() as session:
        user = await session.get(User, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="用户不存在")

        new_password = secrets.token_urlsafe(12)
        pw_hash = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt()).decode()
        user.password_hash = pw_hash
        await session.commit()

    return {"new_password": new_password}
