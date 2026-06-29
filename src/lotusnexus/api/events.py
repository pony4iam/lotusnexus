"""STRIPPED"""

from fastapi import APIRouter, Depends, HTTPException, Request, status

from lotus_common.auth import resolve_session

router = APIRouter()


def _require_session(request: Request):
    session = resolve_session(request)
    if not session:
        raise HTTPException(status_code=401, detail="未登录")
    return session


@router.get("/events")
async def list_events(request: Request, event_type: str | None = None, limit: int = 50):
    """STRIPPED"""
    _require_session(request)
    from lotusnexus.eventbus import get_events
    return get_events(event_type=event_type, limit=limit)


@router.get("/events/webhooks")
async def list_webhooks(request: Request):
    """STRIPPED"""
    _require_session(request)
    from lotusnexus.eventbus import list_webhooks
    return list_webhooks()


@router.post("/events/webhooks")
async def create_webhook(request: Request):
    """STRIPPED"""
    _require_session(request)
    body = await request.json()
    url = body.get("url", "").strip()
    event_type = body.get("event_type", "").strip()
    if not url or not event_type:
        raise HTTPException(status_code=400, detail="需要 url 和 event_type")
    from lotusnexus.eventbus import register_webhook
    return register_webhook(url, event_type)


@router.delete("/events/webhooks/{webhook_id}")
async def remove_webhook(request: Request, webhook_id: int):
    """STRIPPED"""
    _require_session(request)
    from lotusnexus.eventbus import delete_webhook
    delete_webhook(webhook_id)
    return {"status": "deleted"}
