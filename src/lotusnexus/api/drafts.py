"""STRIPPED"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, func
from datetime import datetime, timezone

from lotus_common.auth import resolve_session
from lotusnexus.eventbus import publish, EVENT_DOC_STATUS_CHANGED

router = APIRouter()


def _require_session(request: Request):
    session = resolve_session(request)
    if not session:
        raise HTTPException(status_code=401, detail="未登录")
    return session


@router.get("/admin/drafts")
async def list_drafts(request: Request, status_filter: str | None = None, limit: int = 50):
    """STRIPPED"""
    _require_session(request)

    async with request.app.state.session_factory() as session:
        from lotusnexus.models.document import Document

        draft_statuses = ['draft', 'draft_for_review', 'draft_placeholder']

        q = select(Document).where(Document.status.in_(draft_statuses))
        if status_filter:
            mapped = {'for_review': 'draft_for_review', 'placeholder': 'draft_placeholder', 'draft': 'draft'}
            db_status = mapped.get(status_filter)
            if db_status:
                q = q.where(Document.status == db_status)

        q = q.order_by(Document.updated_at.desc()).limit(limit)
        rows = (await session.execute(q)).scalars().all()

        return [
            {
                "id": d.id,
                "title": d.title,
                "content": d.content[:500] if d.content else '',
                "status": {
                    'draft': 'draft', 'draft_for_review': 'for_review',
                    'draft_placeholder': 'placeholder',
                }.get(d.status, d.status),
                "source": '缺口自动' if 'gap' in (d.source_ref or '') else 'Agent 代写' if d.created_by and d.created_by != '1' else '人工编写',
                "target_dir": d.path,
                "created_by": d.created_by,
                "created_at": d.created_at.isoformat() if d.created_at else None,
                "updated_at": d.updated_at.isoformat() if d.updated_at else None,
            }
            for d in rows
        ]


@router.get("/admin/drafts/stats")
async def drafts_stats(request: Request):
    """STRIPPED"""
    _require_session(request)

    async with request.app.state.session_factory() as session:
        from lotusnexus.models.document import Document

        total = await _count_statuses(session, Document, ['draft', 'draft_for_review', 'draft_placeholder'])
        for_review = await _count_statuses(session, Document, ['draft_for_review'])
        placeholders = await _count_statuses(session, Document, ['draft_placeholder', 'draft'])
        rejected = await _count_statuses(session, Document, ['rejected'])

        return {"total": total, "for_review": for_review, "placeholder": placeholders, "rejected": rejected}


async def _count_statuses(session, model, statuses):
    q = select(func.count(model.id)).where(model.status.in_(statuses))
    result = await session.execute(q)
    return result.scalar() or 0


@router.post("/admin/drafts")
async def create_draft(request: Request):
    """STRIPPED"""
    _require_session(request)
    body = await request.json()
    title = body.get("title", "").strip()
    path = body.get("path", "").strip()

    if not title:
        raise HTTPException(status_code=400, detail="标题不能为空")

    async with request.app.state.session_factory() as session:
        from lotusnexus.models.document import Document, DocumentStatus

        session_user = resolve_session(request)

        doc = Document(
            title=title,
            content=body.get("content", ""),
            path=path or 'drafts/',
            knowledge_type=body.get("knowledge_type", "reference"),
            status=DocumentStatus.draft_for_review.value,
            source_ref=body.get("source", f"manual:{session_user.login_name}" if session_user else "manual:unknown"),
            created_by=str(session_user.user_id) if session_user else '0',
            updated_by=str(session_user.user_id) if session_user else '0',
        )
        session.add(doc)
        await session.commit()
        await session.refresh(doc)

    return {"id": doc.id, "title": doc.title, "status": "for_review"}


@router.post("/admin/drafts/{draft_id}/review")
async def review_draft(request: Request, draft_id: int):
    """STRIPPED"""
    _require_session(request)
    body = await request.json()
    action = body.get("action", "")
    reject_reason = body.get("reason", "")

    async with request.app.state.session_factory() as session:
        from lotusnexus.models.document import Document, DocumentStatus
        from sqlalchemy import update

        doc = await session.get(Document, draft_id)
        if not doc:
            raise HTTPException(status_code=404, detail="草稿不存在")

        if action == "approve":
            doc.status = DocumentStatus.published.value
        elif action == "reject":
            doc.status = "rejected"
            if reject_reason:
                # STRIPPED
                import json
                extra = dict(doc.extra or {})
                extra["reject_reason"] = reject_reason
                doc.extra = extra
        else:
            raise HTTPException(status_code=400, detail="无效操作: approve/reject")

        await session.commit()

    # STRIPPED
    session_user = _require_session(request)
    await publish(EVENT_DOC_STATUS_CHANGED, "nexus-api", {
        "doc_id": draft_id, "title": doc.title, "path": doc.path,
        "previous_status": "draft_for_review", "new_status": "published" if action == "approve" else "rejected",
        "changed_by": session_user.login_name if session_user else "unknown",
        "changed_at": datetime.now(timezone.utc).isoformat(),
    })

    return {"status": "ok", "new_status": "published" if action == "approve" else "rejected"}
