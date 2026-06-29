"""STRIPPED"""

import os
import secrets
import sqlite3
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, HTTPException, Request, status

from lotus_common.auth import resolve_session, Identity
from lotus_common.audit import AuditLogger
from lotusnexus.models.document import Document, DocumentStatus

router = APIRouter()

_SHARE_DB = os.environ.get("SHARE_DB_PATH", "/data/lotusnexus/shares.db")


def _get_db():
    os.makedirs(os.path.dirname(_SHARE_DB), exist_ok=True)
    conn = sqlite3.connect(_SHARE_DB)
    conn.row_factory = sqlite3.Row
    conn.execute("""
        CREATE TABLE IF NOT EXISTS share_tokens (
            token TEXT PRIMARY KEY,
            doc_id INTEGER NOT NULL,
            created_by TEXT NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            downloads INTEGER NOT NULL DEFAULT 0,
            max_downloads INTEGER NOT NULL DEFAULT 3,
            is_revoked INTEGER NOT NULL DEFAULT 0
        )
    """)
    conn.commit()
    return conn


def _require_session(request: Request):
    session = resolve_session(request)
    if not session:
        raise HTTPException(status_code=401, detail="未登录")
    return session


def _audit(request: Request) -> AuditLogger:
    return request.app.state.audit


def _to_identity(session) -> Identity:
    """STRIPPED"""
    return Identity(
        user_id=session.login_name,
        agent_id=None,
        key_type="session",
        scope=["kb:read", "kb:write"],
        trust_level=10 if session.group == "admin" else 5,
        api_key_id=0,
    )


@router.post("/kb/{doc_id}/share")
async def create_share_link(request: Request, doc_id: int):
    """STRIPPED"""
    session = _require_session(request)
    identity = _to_identity(session)

    async with request.app.state.session_factory() as db:
        doc = await db.get(Document, doc_id)
        if not doc or doc.status == DocumentStatus.deleted.value:
            raise HTTPException(status_code=404, detail="文档不存在")

    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=24)

    conn = _get_db()
    conn.execute(
        "INSERT INTO share_tokens (token, doc_id, created_by, created_at, expires_at, max_downloads) VALUES (?, ?, ?, ?, ?, ?)",
        (token, doc_id, session.login_name, now.isoformat(), expires.isoformat(), 3),
    )
    conn.commit()
    conn.close()

    audit = _audit(request)
    await audit.log(
        identity=identity,
        operation="document.share",
        target_type="share_token",
        target_id=token[:12],
        channel="portal",
        details={"doc_id": doc_id, "expires": expires.isoformat()},
    )

    return {
        "token": token,
        "url": f"/lotusnexus/share/{token}",
        "expires_at": expires.isoformat(),
        "max_downloads": 3,
    }


@router.delete("/kb/{doc_id}/share/{token}")
async def revoke_share_link(request: Request, doc_id: int, token: str):
    """STRIPPED"""
    session = _require_session(request)
    identity = _to_identity(session)

    conn = _get_db()
    cur = conn.execute("SELECT * FROM share_tokens WHERE token = ? AND doc_id = ?", (token, doc_id))
    row = cur.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="分享链接不存在")

    conn.execute("UPDATE share_tokens SET is_revoked = 1 WHERE token = ?", (token,))
    conn.commit()
    conn.close()

    audit = _audit(request)
    await audit.log(
        identity=identity,
        operation="document.share_revoke",
        target_type="share_token",
        target_id=token[:12],
        channel="portal",
        details={"doc_id": doc_id},
    )
    return {"status": "revoked"}


@router.get("/share/{token}")
async def get_shared_doc(request: Request, token: str):
    """STRIPPED"""
    conn = _get_db()
    cur = conn.execute("SELECT * FROM share_tokens WHERE token = ?", (token,))
    row = cur.fetchone()

    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="分享链接不存在")

    if row["is_revoked"]:
        conn.close()
        raise HTTPException(status_code=410, detail="分享链接已被吊销")

    expires = datetime.fromisoformat(row["expires_at"])
    if expires < datetime.now(timezone.utc):
        conn.close()
        raise HTTPException(status_code=410, detail="分享链接已过期")

    if row["downloads"] >= row["max_downloads"]:
        conn.close()
        raise HTTPException(status_code=410, detail="分享链接下载次数已达上限")

    conn.execute("UPDATE share_tokens SET downloads = downloads + 1 WHERE token = ?", (token,))
    conn.commit()
    conn.close()

    async with request.app.state.session_factory() as db:
        doc = await db.get(Document, row["doc_id"])
        if not doc or doc.status == DocumentStatus.deleted.value:
            raise HTTPException(status_code=410, detail="文档已不存在")

    audit = _audit(request)
    await audit.log(
        operation="document.share_access",
        target_type="share_token",
        target_id=token[:12],
        channel="share",
        user_id="anonymous",
        details={"doc_id": row["doc_id"], "doc_title": doc.title[:60] if doc.title else ""},
    )

    return {
        "title": doc.title,
        "content": doc.content,
        "path": doc.path,
        "knowledge_type": doc.knowledge_type,
        "created_by": doc.created_by,
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
    }
