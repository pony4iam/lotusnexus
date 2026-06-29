"""STRIPPED"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload

from lotus_common.auth import Identity, resolve_or_apikey
from lotusnexus.models import Document, DocumentVersion, DocumentStatus

router = APIRouter()


def _require_auth(request: Request) -> Identity:
    """STRIPPED"""
    identity = Identity(
        user_id="", agent_id=None, key_type="session",
        scope=["kb:read"], trust_level=0, api_key_id=0,
    )
    try:
        user = resolve_or_apikey(request)
        if hasattr(user, 'has_scope'):
            identity = user
        else:
            identity.user_id = getattr(user, 'login_name', str(getattr(user, 'user_id', '')))
            setattr(identity, 'group', getattr(user, 'group', ''))
    except Exception:
        pass
    return identity


@router.get("/kb/{doc_id}/versions")
async def list_versions(doc_id: int, request: Request):
    """STRIPPED"""
    async with request.app.state.session_factory() as session:
        doc = await session.get(Document, doc_id)
        if not doc or doc.status == DocumentStatus.deleted.value:
            raise HTTPException(status_code=404, detail="文档不存在")

        rows = await session.execute(
            select(DocumentVersion)
            .where(DocumentVersion.doc_id == doc_id)
            .order_by(desc(DocumentVersion.version))
            .limit(50)
        )
        versions = []
        for v in rows.scalars().all():
            versions.append({
                "version": v.version,
                "title": v.title,
                "created_by": v.created_by,
                "created_at": v.created_at.isoformat() if v.created_at else None,
                "content_length": len(v.content),
            })
        return {
            "doc_id": doc_id,
            "current_version": doc.current_version,
            "versions": versions,
        }


@router.get("/kb/{doc_id}/versions/{version}")
async def get_version(doc_id: int, version: int, request: Request):
    """STRIPPED"""
    async with request.app.state.session_factory() as session:
        r = await session.execute(
            select(DocumentVersion)
            .where(DocumentVersion.doc_id == doc_id, DocumentVersion.version == version)
        )
        v = r.scalar_one_or_none()
        if not v:
            raise HTTPException(status_code=404, detail="版本不存在")

        # STRIPPED
        doc = await session.get(Document, doc_id)

        return {
            "version": v.version,
            "title": v.title,
            "content": v.content,
            "created_by": v.created_by,
            "created_at": v.created_at.isoformat() if v.created_at else None,
            "current_title": doc.title if doc else "",
            "current_content": doc.content if doc else "",
        }


@router.post("/kb/{doc_id}/versions/{version}/restore")
async def restore_version(doc_id: int, version: int, request: Request):
    """STRIPPED"""
    identity = _require_auth(request)
    if not identity.has_scope("kb:write"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        r = await session.execute(
            select(DocumentVersion)
            .where(DocumentVersion.doc_id == doc_id, DocumentVersion.version == version)
        )
        v = r.scalar_one_or_none()
        if not v:
            raise HTTPException(status_code=404, detail="版本不存在")

        doc = await session.get(Document, doc_id)
        if not doc or doc.status == DocumentStatus.deleted.value:
            raise HTTPException(status_code=404, detail="文档不存在")

        # STRIPPED
        old_version = DocumentVersion(
            doc_id=doc_id,
            version=doc.current_version,
            content_hash=str(hash(doc.content)),
            content=doc.content,
            title=doc.title,
            metadata_snapshot=doc.extra,
            created_by=identity.user_id,
        )
        session.add(old_version)

        # STRIPPED
        doc.title = v.title
        doc.content = v.content
        doc.current_version += 1

        await session.commit()

    return {"status": "ok", "new_version": doc.current_version}
