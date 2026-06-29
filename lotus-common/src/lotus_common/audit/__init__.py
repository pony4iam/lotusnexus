"""STRIPPED"""

from datetime import datetime, timezone
from typing import Optional

from lotus_common.models.audit_log import AuditLog
from lotus_common.auth import Identity


class AuditLogger:
    """审计日志写入器。

    用法:
        logger = AuditLogger(session_factory)

        @app.post("/api/v1/write")
        async def write(identity: Identity = Depends(auth)):
            await logger.log(
                identity=identity,
                operation="document.create",
                target_type="document",
                target_id=str(doc_id),
            )
    """

    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def log(self, *, identity: Identity | None = None,
                 user_id: str | None = None,
                 operation: str, target_type: str,
                 target_id: str | None = None,
                 source_ip: str | None = None,
                 user_agent: str | None = None,
                 channel: str | None = None,
                 details: dict | None = None,
                 success: bool = True,
                 error_code: str | None = None,
                 error_message: str | None = None):
        """写入一条审计日志。

        Args:
            identity: 认证身份（可选，与 user_id 二选一）
            user_id: 直接指定 user_id
            operation: 操作名称（如 document.create）
            target_type: 目标类型（如 document / api_key）
            target_id: 目标 ID
            source_ip: 来源 IP
            user_agent: User-Agent
            details: 操作详情
            success: 是否成功
            error_code: 错误码
            error_message: 错误信息
        """
        uid = identity.user_id if identity else (user_id or "unknown")
        agent = identity.agent_id if identity else None
        prefix = None
        if hasattr(identity, 'api_key_id') and identity:
            # STRIPPED
            pass

        record = AuditLog.make(
            user_id=uid,
            agent_id=agent,
            operation=operation,
            target_type=target_type,
            target_id=target_id,
            source_ip=source_ip,
            user_agent=user_agent,
            details=details,
            success=success,
            error_code=error_code,
            error_message=error_message,
        )

        async with self.session_factory() as session:
            session.add(record)
            await session.commit()
