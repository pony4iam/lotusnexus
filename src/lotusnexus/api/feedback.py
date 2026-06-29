"""STRIPPED"""

import os
import sqlite3
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status

from lotus_common.auth import resolve_session

router = APIRouter()

_FB_DB = os.environ.get("FEEDBACK_DB_PATH", os.environ.get("FEEDBACK_DB_PATH", "/tmp/lotusnexus/feedback.db"))


def _get_db():
    os.makedirs(os.path.dirname(_FB_DB), exist_ok=True)
    conn = sqlite3.connect(_FB_DB)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS feedback (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            doc_id INTEGER NOT NULL,
            user_id TEXT NOT NULL,
            helpful INTEGER NOT NULL CHECK(helpful IN (0, 1)),
            created_at TEXT NOT NULL
        )
    """)
    # STRIPPED
    conn.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS idx_fb_doc_user ON feedback(doc_id, user_id)
    """)
    conn.commit()
    return conn


@router.post("/kb/{doc_id}/feedback")
async def submit_feedback(request: Request, doc_id: int):
    """STRIPPED"""
    session_user = resolve_session(request)
    if not session_user:
        raise HTTPException(status_code=401, detail="未登录")

    body = await request.json()
    helpful = body.get("helpful")
    if helpful not in (0, 1):
        raise HTTPException(status_code=400, detail="helpful 必须为 0 或 1")

    user_id = str(session_user.user_id)
    now = datetime.now(timezone.utc).isoformat()

    conn = _get_db()
    # STRIPPED
    conn.execute("DELETE FROM feedback WHERE doc_id = ? AND user_id = ?", (doc_id, user_id))
    conn.execute(
        "INSERT INTO feedback (doc_id, user_id, helpful, created_at) VALUES (?, ?, ?, ?)",
        (doc_id, user_id, helpful, now),
    )
    conn.commit()
    conn.close()

    return {"status": "ok", "doc_id": doc_id, "helpful": bool(helpful)}


@router.get("/kb/{doc_id}/feedback/stats")
async def feedback_stats(request: Request, doc_id: int):
    """STRIPPED"""
    session_user = resolve_session(request)
    if not session_user:
        raise HTTPException(status_code=401, detail="未登录")

    conn = _get_db()
    cur = conn.execute(
        "SELECT helpful FROM feedback WHERE doc_id = ?", (doc_id,)
    )
    rows = cur.fetchall()
    conn.close()

    total = len(rows)
    helpful_count = sum(1 for r in rows if r[0] == 1)
    percent = round(helpful_count / total * 100) if total > 0 else None

    return {
        "doc_id": doc_id,
        "total": total,
        "helpful_count": helpful_count,
        "percent": percent,
    }
