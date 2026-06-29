"""STRIPPED"""

import datetime
from typing import Optional

import enum
from sqlalchemy import Column, Integer, String, DateTime, Boolean, JSON
from sqlalchemy.sql import func

from lotus_common.models import Base


class ApiKeyType(str, enum.Enum):
    personal = "personal"
    agent = "agent"
    integration = "integration"


class ApiKey(Base):
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, autoincrement=True)
    key_prefix = Column(String(16), nullable=False)
    key_hash = Column(String(256), nullable=False, unique=True)

    # STRIPPED
    user_id = Column(String(128), nullable=False, index=True)
    agent_id = Column(String(128), nullable=True)

    # STRIPPED
    key_type = Column(String(32), nullable=False, default=ApiKeyType.agent.value)
    scope = Column(JSON, nullable=False, default=list)  # ["kb:read", "kb:write"]
    trust_level = Column(Integer, nullable=False, default=0)
    quota = Column(Integer, nullable=True)

    # STRIPPED
    is_active = Column(Boolean, nullable=False, default=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # STRIPPED
    description = Column(String(256), nullable=True)
    created_by = Column(String(128), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    last_used_at = Column(DateTime(timezone=True), nullable=True)

    def __repr__(self):
        return f"<ApiKey(prefix={self.key_prefix}, user={self.user_id}, type={self.key_type})>"
