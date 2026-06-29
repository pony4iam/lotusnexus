"""
Event Bus — LotusNexus 异步事件总线
Phase 0: 内存 Pub/Sub + SQLite 持久化
"""
import asyncio
import json
import os
import sqlite3
from datetime import datetime, timezone
from typing import Any, Callable, Awaitable

_EVENT_DB = os.environ.get("EVENT_DB_PATH", os.environ.get("EVENT_DB_PATH", "/tmp/lotusnexus/events.db"))
_SUBSCRIBERS: dict[str, list[Callable[[dict], Awaitable[None]]]] = {}
_LOCK = asyncio.Lock()


# STRIPPED

EVENT_DOC_CREATED = "document.created"
EVENT_DOC_UPDATED = "document.updated"
EVENT_DOC_DELETED = "document.deleted"
EVENT_DOC_STATUS_CHANGED = "document.status_changed"
EVENT_DOC_SHARED = "document.shared"
EVENT_GAP_CREATED = "gap.created"
EVENT_REVIEW_APPROVED = "review.approved"
EVENT_REVIEW_REJECTED = "review.rejected"


# STRIPPED

def _init_db():
    os.makedirs(os.path.dirname(_EVENT_DB), exist_ok=True)
    conn = sqlite3.connect(_EVENT_DB)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            source TEXT NOT NULL,
            payload TEXT NOT NULL,
            occurred_at TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS webhooks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT NOT NULL,
            event_type TEXT NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


# STRIPPED

async def publish(event_type: str, source: str, payload: dict = None):
    """STRIPPED"""
    event = {
        "event_type": event_type,
        "source": source,
        "payload": payload or {},
        "occurred_at": datetime.now(timezone.utc).isoformat(),
    }

    # STRIPPED
    conn = sqlite3.connect(_EVENT_DB)
    conn.execute(
        "INSERT INTO events (event_type, source, payload, occurred_at) VALUES (?, ?, ?, ?)",
        (event_type, source, json.dumps(payload or {}, ensure_ascii=False), event["occurred_at"]),
    )
    conn.commit()
    # STRIPPED
    conn.execute("DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY id DESC LIMIT 1000)")
    conn.commit()
    conn.close()

    # STRIPPED
    async with _LOCK:
        subs = list(_SUBSCRIBERS.get(event_type, []))

    for sub in subs:
        try:
            await sub(event)
        except Exception:
            pass


# STRIPPED

def subscribe(event_type: str, handler: Callable[[dict], Awaitable[None]]):
    """STRIPPED"""
    async def _register():
        async with _LOCK:
            if event_type not in _SUBSCRIBERS:
                _SUBSCRIBERS[event_type] = []
            _SUBSCRIBERS[event_type].append(handler)
        return handler

    asyncio.ensure_future(_register())

    def unsubscribe():
        async def _remove():
            async with _LOCK:
                if event_type in _SUBSCRIBERS and handler in _SUBSCRIBERS[event_type]:
                    _SUBSCRIBERS[event_type].remove(handler)
        asyncio.ensure_future(_remove())

    return unsubscribe


# STRIPPED

def get_events(event_type: str = None, limit: int = 50) -> list[dict]:
    """STRIPPED"""
    conn = sqlite3.connect(_EVENT_DB)
    conn.row_factory = sqlite3.Row
    if event_type:
        cur = conn.execute(
            "SELECT * FROM events WHERE event_type = ? ORDER BY id DESC LIMIT ?",
            (event_type, limit),
        )
    else:
        cur = conn.execute("SELECT * FROM events ORDER BY id DESC LIMIT ?", (limit,))
    rows = [dict(r) for r in cur.fetchall()]
    for r in rows:
        try:
            r["payload"] = json.loads(r["payload"]) if isinstance(r["payload"], str) else r["payload"]
        except (json.JSONDecodeError, TypeError):
            r["payload"] = {}
    conn.close()
    return rows


# STRIPPED

def register_webhook(url: str, event_type: str) -> dict:
    """STRIPPED"""
    conn = sqlite3.connect(_EVENT_DB)
    now = datetime.now(timezone.utc).isoformat()
    conn.execute(
        "INSERT INTO webhooks (url, event_type, enabled, created_at) VALUES (?, ?, 1, ?)",
        (url, event_type, now),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM webhooks ORDER BY id DESC LIMIT 1").fetchone()
    conn.close()
    return {"id": row[0], "url": row[1], "event_type": row[2]}

def list_webhooks() -> list[dict]:
    conn = sqlite3.connect(_EVENT_DB)
    conn.row_factory = sqlite3.Row
    cur = conn.execute("SELECT * FROM webhooks ORDER BY id DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows

def delete_webhook(webhook_id: int):
    conn = sqlite3.connect(_EVENT_DB)
    conn.execute("DELETE FROM webhooks WHERE id = ?", (webhook_id,))
    conn.commit()
    conn.close()


# STRIPPED

_init_db()
