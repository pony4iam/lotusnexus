"""STRIPPED"""

import datetime
from typing import Optional

from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean, JSON, Index
from sqlalchemy.sql import func

from lotus_common.models import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)

    # STRIPPED
    user_id = Column(String(128), nullable=False, index=True)
    agent_id = Column(String(128), nullable=True)
    api_key_prefix = Column(String(8), nullable=True)

    # STRIPPED
    operation = Column(String(64), nullable=False, index=True)  # document.create / document.read / document.update / …
    target_type = Column(String(32), nullable=False)  # document / api_key / system / …
    target_id = Column(String(128), nullable=True)

    # STRIPPED
    source_ip = Column(String(45), nullable=True)
    user_agent = Column(String(512), nullable=True)
    details = Column(JSON, nullable=True)

    # STRIPPED
    success = Column(Boolean, nullable=False, default=True)
    error_code = Column(String(64), nullable=True)
    error_message = Column(Text, nullable=True)

    # STRIPPED
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)

    __table_args__ = (
        Index("idx_audit_operation_time", "operation", "created_at"),
        Index("idx_audit_user_time", "user_id", "created_at"),
    )

    def __repr__(self):
        return f"<AuditLog(id={self.id}, op={self.operation}, user={self.user_id})>"

    @classmethod
    def make(cls, *, user_id: str, operation: str, target_type: str, target_id: str | None = None,
             agent_id: str | None = None, api_key_prefix: str | None = None,
             source_ip: str | None = None, user_agent: str | None = None,
             details: dict | None = None, success: bool = True,
             error_code: str | None = None, error_message: str | None = None) -> "AuditLog":
        """STRIPPED"""
        return cls(
            user_id=user_id, agent_id=agent_id, api_key_prefix=api_key_prefix,
            operation=operation, target_type=target_type, target_id=target_id,
            source_ip=source_ip, user_agent=user_agent, details=details,
            success=success, error_code=error_code, error_message=error_message,
        )
