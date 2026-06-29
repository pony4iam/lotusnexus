"""STRIPPED"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, desc, text

from lotus_common.auth import Identity
from lotusnexus.api.kb import get_identity

router = APIRouter()


@router.get("/me/quota")
async def my_quota(
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    rate_limiter = getattr(request.app.state, "rate_limiter", None)
    if not rate_limiter:
        return {"max_requests": 0, "remaining": 0, "window_seconds": 60, "resets_in": 0}

    key_id = getattr(identity, "api_key_id", 0) or 0
    remaining = rate_limiter.remaining(key_id)
    max_req = getattr(rate_limiter, "max_requests", 100)
    window = getattr(rate_limiter, "window_seconds", 60)

    # STRIPPED
    cfg = getattr(request.app.state, "security_configs", {})
    rlc = cfg.get("rate_limit_config", {})
    if rlc:
        max_req = rlc.get("api_max_requests", max_req)
        window = rlc.get("api_window_seconds", window)

    return {
        "max_requests": max_req,
        "remaining": remaining,
        "window_seconds": window,
        "resets_in": window,
    }


@router.get("/me/operations")
async def my_operations(
    request: Request,
    limit: int = 20,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        rows = await session.execute(
            text("""
                SELECT id, operation, target_type, target_id, details, success, created_at
                FROM audit_logs
                WHERE user_id = :uid
                ORDER BY id DESC
                LIMIT :lim
            """),
            {"uid": identity.user_id, "lim": limit},
        )
        items = []
        for r in rows.all():
            items.append({
                "id": r[0],
                "operation": r[1],
                "target_type": r[2],
                "target_id": r[3],
                "details": r[4] if r[4] else {},
                "success": r[5],
                "created_at": str(r[6]) if r[6] else None,
            })
        return {"items": items, "total": len(items)}


@router.get("/me/knowledge/{doc_id}/status")
async def my_knowledge_status(
    doc_id: int,
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        from lotusnexus.models.document import Document
        r = await session.execute(
            select(Document.id, Document.title, Document.status, Document.path, Document.knowledge_type)
            .where(Document.id == doc_id)
        )
        row = r.one_or_none()
        if not row:
            raise HTTPException(status_code=404, detail="文档不存在")

        return {
            "id": row.id,
            "title": row.title,
            "status": row.status,
            "path": row.path,
            "knowledge_type": row.knowledge_type,
        }
