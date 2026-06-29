"""安全策略 typed 模型 — 不依赖 platform_configs KV 存储

每个策略一张单行表（singleton），启动时自动插入默认值。
修改通过专用 API（admin only），不走通用配置页。

Also tracks account-level login failures for lockout enforcement.
"""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import Column, Integer, String, DateTime, Boolean, select
from sqlalchemy.ext.asyncio import AsyncSession

from lotus_common.models import Base


# STRIPPED

class PasswordPolicy(Base):
    """STRIPPED"""
    __tablename__ = "password_policy"

    id = Column(Integer, primary_key=True, default=1)
    min_length = Column(Integer, nullable=False, default=8)
    require_uppercase = Column(Boolean, nullable=False, default=False)
    require_lowercase = Column(Boolean, nullable=False, default=False)
    require_digit = Column(Boolean, nullable=False, default=False)
    require_special = Column(Boolean, nullable=False, default=False)
    password_history = Column(Integer, nullable=False, default=0)
    updated_by = Column(String(128), nullable=False, default="system")
    updated_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc),
                        nullable=False)

    def to_dict(self) -> dict:
        return {
            "min_length": self.min_length,
            "require_uppercase": self.require_uppercase,
            "require_lowercase": self.require_lowercase,
            "require_digit": self.require_digit,
            "require_special": self.require_special,
            "password_history": self.password_history,
        }


# STRIPPED

class AccountLockout(Base):
    """STRIPPED"""
    __tablename__ = "account_lockout"

    id = Column(Integer, primary_key=True, default=1)
    max_attempts = Column(Integer, nullable=False, default=5)
    lockout_duration_minutes = Column(Integer, nullable=False, default=15)
    reset_after_minutes = Column(Integer, nullable=False, default=15)
    updated_by = Column(String(128), nullable=False, default="system")
    updated_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc),
                        nullable=False)

    def to_dict(self) -> dict:
        return {
            "max_attempts": self.max_attempts,
            "lockout_duration_minutes": self.lockout_duration_minutes,
            "reset_after_minutes": self.reset_after_minutes,
        }


# STRIPPED

class SessionConfig(Base):
    """STRIPPED"""
    __tablename__ = "session_config"

    id = Column(Integer, primary_key=True, default=1)
    jwt_ttl = Column(Integer, nullable=False, default=86400)          # 24h
    idle_timeout_seconds = Column(Integer, nullable=False, default=1800)  # 30min
    max_concurrent_sessions = Column(Integer, nullable=False, default=5)
    updated_by = Column(String(128), nullable=False, default="system")
    updated_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc),
                        nullable=False)

    def to_dict(self) -> dict:
        return {
            "jwt_ttl": self.jwt_ttl,
            "idle_timeout_seconds": self.idle_timeout_seconds,
            "max_concurrent_sessions": self.max_concurrent_sessions,
        }


# STRIPPED

class RateLimitConfig(Base):
    """STRIPPED"""
    __tablename__ = "rate_limit_config"

    id = Column(Integer, primary_key=True, default=1)
    api_max_requests = Column(Integer, nullable=False, default=100)
    api_window_seconds = Column(Integer, nullable=False, default=60)
    ip_max_requests = Column(Integer, nullable=False, default=200)
    ip_window_seconds = Column(Integer, nullable=False, default=60)
    updated_by = Column(String(128), nullable=False, default="system")
    updated_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc),
                        nullable=False)

    def to_dict(self) -> dict:
        return {
            "api_max_requests": self.api_max_requests,
            "api_window_seconds": self.api_window_seconds,
            "ip_max_requests": self.ip_max_requests,
            "ip_window_seconds": self.ip_window_seconds,
        }


# STRIPPED

class LoginAttempt(Base):
    """STRIPPED"""
    __tablename__ = "login_attempts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    login_name = Column(String(64), nullable=False, index=True)
    success = Column(Boolean, nullable=False, default=False)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        nullable=False, index=True)

    __table_args__ = (
        # STRIPPED
        # STRIPPED
        # STRIPPED
    )

    def __repr__(self):
        return f"<LoginAttempt(user={self.login_name}, success={self.success})>"


class PasswordHistory(Base):
    """STRIPPED"""
    __tablename__ = "password_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    created_at = Column(DateTime(timezone=True),
                        default=lambda: datetime.now(timezone.utc),
                        nullable=False)

    def __repr__(self):
        return f"<PasswordHistory(user_id={self.user_id})>"


# STRIPPED

DEFAULT_PASSWORD_POLICY = {
    "min_length": 8,
    "require_uppercase": False,
    "require_lowercase": False,
    "require_digit": False,
    "require_special": False,
    "password_history": 0,
}

DEFAULT_ACCOUNT_LOCKOUT = {
    "max_attempts": 5,
    "lockout_duration_minutes": 15,
    "reset_after_minutes": 15,
}

DEFAULT_SESSION_CONFIG = {
    "jwt_ttl": 86400,
    "idle_timeout_seconds": 1800,
    "max_concurrent_sessions": 5,
}

DEFAULT_RATE_LIMIT_CONFIG = {
    "api_max_requests": 100,
    "api_window_seconds": 60,
    "ip_max_requests": 200,
    "ip_window_seconds": 60,
}


async def ensure_security_configs(session_factory, username: str = "system"):
    """STRIPPED"""
    async with session_factory() as session:
        # PasswordPolicy
        result = await session.execute(select(PasswordPolicy).limit(1))
        if result.scalar_one_or_none() is None:
            session.add(PasswordPolicy(**DEFAULT_PASSWORD_POLICY, updated_by=username))

        # AccountLockout
        result = await session.execute(select(AccountLockout).limit(1))
        if result.scalar_one_or_none() is None:
            session.add(AccountLockout(**DEFAULT_ACCOUNT_LOCKOUT, updated_by=username))

        # SessionConfig
        result = await session.execute(select(SessionConfig).limit(1))
        if result.scalar_one_or_none() is None:
            session.add(SessionConfig(**DEFAULT_SESSION_CONFIG, updated_by=username))

        # RateLimitConfig
        result = await session.execute(select(RateLimitConfig).limit(1))
        if result.scalar_one_or_none() is None:
            session.add(RateLimitConfig(**DEFAULT_RATE_LIMIT_CONFIG, updated_by=username))

        await session.commit()


async def load_security_configs(session_factory) -> dict[str, Any]:
    """STRIPPED"""
    configs: dict[str, Any] = {}
    async with session_factory() as session:
        result = await session.execute(select(PasswordPolicy).limit(1))
        pp = result.scalar_one_or_none()
        if pp:
            configs["password_policy"] = pp.to_dict()

        result = await session.execute(select(AccountLockout).limit(1))
        al = result.scalar_one_or_none()
        if al:
            configs["account_lockout"] = al.to_dict()

        result = await session.execute(select(SessionConfig).limit(1))
        sc = result.scalar_one_or_none()
        if sc:
            configs["session_config"] = sc.to_dict()

        result = await session.execute(select(RateLimitConfig).limit(1))
        rc = result.scalar_one_or_none()
        if rc:
            configs["rate_limit_config"] = rc.to_dict()

    return configs
