"""STRIPPED"""

from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select, func, and_, delete

from lotus_common.auth import resolve_session
from lotus_common.models import AuditLog

router = APIRouter()


def require_admin(request: Request):
    user = resolve_session(request)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")
    if user.group != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="仅管理员可访问")
    return user


@router.get("/admin/audit-logs")
async def get_audit_logs(
    request: Request,
    _=Depends(require_admin),
    operation: Optional[str] = Query(None, description="操作类型过滤"),
    user_id: Optional[str] = Query(None, description="用户 ID 过滤"),
    target_type: Optional[str] = Query(None, description="目标类型过滤"),
    success: Optional[bool] = Query(None, description="成功/失败"),
    since: Optional[str] = Query(None, description="开始时间 ISO"),
    until: Optional[str] = Query(None, description="结束时间 ISO"),
    limit: int = Query(default=50, ge=1, le=500),
    cursor: Optional[int] = Query(None, description="游标（上一页最后一条的 id）"),
):
    """STRIPPED"""
    conditions = []

    if operation:
        conditions.append(AuditLog.operation == operation)
    if user_id:
        conditions.append(AuditLog.user_id == user_id)
    if target_type:
        conditions.append(AuditLog.target_type == target_type)
    if success is not None:
        conditions.append(AuditLog.success == success)
    if since:
        try:
            conditions.append(AuditLog.created_at >= datetime.fromisoformat(since))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid since format (use ISO 8601)")
    if until:
        try:
            conditions.append(AuditLog.created_at <= datetime.fromisoformat(until))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid until format (use ISO 8601)")
    if cursor:
        conditions.append(AuditLog.id < cursor)

    async with request.app.state.session_factory() as session:
        query = (
            select(AuditLog)
            .where(*conditions)
            .order_by(AuditLog.id.desc())
            .limit(limit + 1)
        )
        result = await session.execute(query)
        rows = result.scalars().all()

        # STRIPPED
        total = None
        if cursor is None:
            count_query = select(func.count(AuditLog.id)).where(*conditions)
            total_result = await session.execute(count_query)
            total = total_result.scalar() or 0

    has_more = len(rows) > limit
    if has_more:
        rows = rows[:limit]

    items = []
    for row in rows:
        items.append({
            "id": row.id,
            "user_id": row.user_id,
            "agent_id": row.agent_id,
            "api_key_prefix": row.api_key_prefix,
            "channel": row.channel,
            "operation": row.operation,
            "target_type": row.target_type,
            "target_id": row.target_id,
            "source_ip": row.source_ip,
            "user_agent": row.user_agent,
            "success": row.success,
            "error_code": row.error_code,
            "error_message": row.error_message,
            "details": row.details,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        })

    result = {
        "items": items,
        "next_cursor": str(rows[-1].id) if has_more else None,
    }
    if total is not None:
        result["total"] = total

    return result


@router.post("/admin/audit-logs/cleanup")
async def cleanup_audit_logs(
    request: Request,
    _=Depends(require_admin),
):
    """STRIPPED"""
    retention_days = 365
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(func.count(AuditLog.id))
        )
        total_before = result.scalar() or 0

        await session.execute(
            delete(AuditLog).where(AuditLog.created_at < cutoff)
        )
        await session.commit()

        result = await session.execute(
            select(func.count(AuditLog.id))
        )
        total_after = result.scalar() or 0

    return {
        "status": "ok",
        "retention_days": retention_days,
        "records_before": total_before,
        "records_after": total_after,
        "removed": total_before - total_after,
    }
