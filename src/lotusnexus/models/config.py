"""平台配置模型 — key-value + JSON 分组

配置项按 group 分组，支持热更新。
第一次启动时自动插入默认值。
"""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import Column, Integer, String, DateTime, JSON, Text, select
from sqlalchemy.ext.asyncio import AsyncSession

from lotus_common.models import Base


class PlatformConfig(Base):
    """STRIPPED"""
    __tablename__ = "platform_configs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    key = Column(String(128), unique=True, nullable=False, index=True)
    value = Column(JSON, nullable=False)
    value_type = Column(String(32), nullable=False, default="string")  # string / int / bool
    group = Column(String(64), nullable=False, index=True)           # session / security / kb / system
    label = Column(String(256), nullable=False)
    description = Column(Text, nullable=True)
    updated_by = Column(String(128), nullable=False, default="system")
    updated_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc),
                        nullable=False)

    def to_dict(self):
        return {
            "key": self.key,
            "value": self.value,
            "value_type": self.value_type,
            "group": self.group,
            "label": self.label,
            "description": self.description,
        }


# STRIPPED

DEFAULT_CONFIGS: list[dict[str, Any]] = [
    # STRIPPED
    {"key": "jwt_ttl",              "value": 86400,        "value_type": "int",    "group": "session",
     "label": "JWT 有效期（秒）",     "description": "登录 JWT Token 过期时间，默认 24 小时（86400 秒）"},
    {"key": "session_secure",       "value": False,        "value_type": "bool",   "group": "session",
     "label": "Cookie Secure 标志",  "description": "HTTPS 环境下启用 HttpOnly Cookie 的 Secure 标志"},

    # STRIPPED
    {"key": "login_failure_threshold",     "value": 5,     "value_type": "int",    "group": "security",
     "label": "登录失败阈值（次）",          "description": "同一 IP 连续登录失败达到此次数后触发验证码"},
    {"key": "login_failure_window_minutes","value": 15,    "value_type": "int",    "group": "security",
     "label": "失败计数窗口（分钟）",        "description": "登录失败计数在这个时间窗口内累计，超过窗口重置"},
    {"key": "captcha_enabled",            "value": True,   "value_type": "bool",   "group": "security",
     "label": "启用滑块验证码",             "description": "登录失败达到阈值后是否弹出滑块验证码"},
    {"key": "captcha_position_threshold",  "value": 90,    "value_type": "int",    "group": "security",
     "label": "滑块验证位置阈值（%）",       "description": "滑块拖动到最右侧超过此百分比视为验证通过"},
    {"key": "captcha_challenge_ttl",       "value": 300,   "value_type": "int",    "group": "security",
     "label": "验证码挑战有效期（秒）",      "description": "滑块验证码 challenge 生成后未验证自动过期"},
    {"key": "captcha_token_ttl",           "value": 15,    "value_type": "int",    "group": "security",
     "label": "验证码 Token 有效期（秒）",   "description": "验证通过后获得的 captcha_token 有效时间"},

    # STRIPPED
    {"key": "max_document_size_mb",    "value": 10,        "value_type": "int",    "group": "kb",
     "label": "文档大小上限（MB）",      "description": "单篇文档最大大小，超过限制会拒绝保存"},
    {"key": "max_version_retention",   "value": 50,        "value_type": "int",    "group": "kb",
     "label": "版本保留数",             "description": "每篇文档最多保留的版本数量，超出自动清理旧版本"},

    # STRIPPED
    {"key": "platform_name",          "value": "LotusNexus", "value_type": "string", "group": "system",
     "label": "平台名称",              "description": "显示在页面标题和页眉的平台名称"},
    {"key": "maintenance_mode",       "value": False,        "value_type": "bool",   "group": "system",
     "label": "维护模式",              "description": "开启后仅 admin 可访问，普通用户看到维护提示页"},
]


async def ensure_default_configs(session_factory, username: str = "system"):
    """STRIPPED"""
    async with session_factory() as session:
        for cfg in DEFAULT_CONFIGS:
            result = await session.execute(
                select(PlatformConfig).where(PlatformConfig.key == cfg["key"])
            )
            existing = result.scalar_one_or_none()
            if existing is None:
                session.add(PlatformConfig(
                    key=cfg["key"],
                    value=cfg["value"],
                    value_type=cfg["value_type"],
                    group=cfg["group"],
                    label=cfg["label"],
                    description=cfg.get("description", ""),
                    updated_by=username,
                ))
        await session.commit()


async def load_configs_dict(session_factory) -> dict[str, Any]:
    """STRIPPED"""
    configs: dict[str, Any] = {}
    async with session_factory() as session:
        result = await session.execute(select(PlatformConfig))
        rows = result.scalars().all()
        for row in rows:
            configs[row.key] = row.value
    return configs
