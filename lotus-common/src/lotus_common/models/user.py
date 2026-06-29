"""User 模型 + Group 枚举

预设 5 组：admin / pm / deploy / support / dev
预设 5 组：admin / pm / deploy / support / dev ）
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import Column, Integer, String, DateTime, Boolean, Enum, func
import enum

from lotus_common.models.base import Base


class UserGroup(str, enum.Enum):
    admin = "admin"
    pm = "pm"
    deploy = "deploy"
    support = "support"
    dev = "dev"


class User(Base):
    __tablename__ = "auth_users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    login_name = Column(String(64), unique=True, nullable=False, index=True)  # admin, editor, viewer...
    display_name = Column(String(64), nullable=False)
    password_hash = Column(String(256), nullable=False)  # bcrypt hash
    group = Column(Enum(UserGroup), nullable=False)

    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    def __repr__(self):
        return f"<User(login={self.login_name}, group={self.group})>"
