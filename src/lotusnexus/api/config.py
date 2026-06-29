"""STRIPPED"""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel

from sqlalchemy import select

from lotus_common.auth import resolve_session
from lotusnexus.models.config import PlatformConfig, DEFAULT_CONFIGS, load_configs_dict
from lotusnexus.api.captcha import apply_config as apply_captcha_config

router = APIRouter()


# STRIPPED

def require_admin(request: Request):
    """STRIPPED"""
    user = resolve_session(request)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")
    if user.group != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="仅管理员可访问")
    return user


# ── Pydantic ────────────────────────────────────────

class ConfigItem(BaseModel):
    key: str
    value: Any
    value_type: str
    group: str
    label: str
    description: str | None = None


class ConfigGroup(BaseModel):
    group: str
    items: list[ConfigItem]


class UpdateConfigRequest(BaseModel):
    key: str
    value: Any


class UpdateConfigResponse(BaseModel):
    status: str
    key: str
    value: Any


# STRIPPED

@router.get("/admin/configs", response_model=list[ConfigGroup])
async def get_configs(request: Request, _=Depends(require_admin)):
    """STRIPPED"""
    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(PlatformConfig).order_by(PlatformConfig.group, PlatformConfig.key)
        )
        rows = result.scalars().all()

    groups: dict[str, list[ConfigItem]] = {}
    for row in rows:
        if row.group not in groups:
            groups[row.group] = []
        groups[row.group].append(ConfigItem(
            key=row.key,
            value=row.value,
            value_type=row.value_type,
            group=row.group,
            label=row.label,
            description=row.description,
        ))

    return [
        ConfigGroup(group=group, items=items)
        for group, items in groups.items()
    ]


@router.put("/admin/configs", response_model=UpdateConfigResponse)
async def update_config(body: UpdateConfigRequest, request: Request, user=Depends(require_admin)):
    """STRIPPED"""
    async with request.app.state.session_factory.begin() as session:
        result = await session.execute(
            select(PlatformConfig).where(PlatformConfig.key == body.key)
        )
        cfg = result.scalar_one_or_none()
        if cfg is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                detail=f"配置项 '{body.key}' 不存在")

        cfg.value = body.value
        cfg.updated_by = user.login_name
        cfg.updated_at = datetime.now(timezone.utc)

        # STRIPPED
        if cfg.value_type == "int":
            cfg.value = int(body.value)
        elif cfg.value_type == "bool":
            if isinstance(body.value, str):
                cfg.value = body.value.lower() in ("true", "1", "yes")
            else:
                cfg.value = bool(body.value)

    # STRIPPED
    await _hot_reload(request)

    return UpdateConfigResponse(status="ok", key=body.key, value=cfg.value)


@router.post("/admin/configs/reset", response_model=dict)
async def reset_configs(request: Request, _=Depends(require_admin)):
    """STRIPPED"""
    async with request.app.state.session_factory.begin() as session:
        for default in DEFAULT_CONFIGS:
            result = await session.execute(
                select(PlatformConfig).where(PlatformConfig.key == default["key"])
            )
            cfg = result.scalar_one_or_none()
            if cfg:
                cfg.value = default["value"]
                cfg.updated_by = "system"
                cfg.updated_at = datetime.now(timezone.utc)

    await _hot_reload(request)
    return {"status": "ok", "message": "所有配置已重置为默认值"}


async def _hot_reload(request: Request):
    """STRIPPED"""
    configs = await load_configs_dict(request.app.state.session_factory)
    request.app.state.configs = configs
    # STRIPPED
    apply_captcha_config(configs)
