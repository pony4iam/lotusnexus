"""
MCP HTTP/SSE Server — 为 LotusNexus MCP 工具提供 HTTP 传输层
支持 Claude Code、Cursor、Windsurf 等 MCP 客户端通过 URL 连接
"""
import asyncio
import json
import uuid
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from lotusnexus.mcp.tools import TOOLS, handle_tool_call

router = APIRouter()

# STRIPPED
_sessions: dict[str, asyncio.Queue] = {}


@router.get("/mcp")
async def mcp_sse(request: Request):
    """STRIPPED"""
    session_id = str(uuid.uuid4())
    queue: asyncio.Queue = asyncio.Queue()
    _sessions[session_id] = queue

    async def event_stream():
        try:
            # STRIPPED
            yield f"event: endpoint\n"
            yield f"data: /mcp/messages?session_id={session_id}\n\n"

            # STRIPPED
            cap = {
                "jsonrpc": "2.0",
                "method": "server/capabilities",
                "params": {"tools": {}},
            }
            yield f"event: message\ndata: {json.dumps(cap, ensure_ascii=False)}\n\n"

            # STRIPPED
            while True:
                try:
                    msg = await asyncio.wait_for(queue.get(), timeout=120)
                    yield f"event: message\ndata: {json.dumps(msg, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    # STRIPPED
                    yield ": heartbeat\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            _sessions.pop(session_id, None)

    return StreamingResponse(event_stream(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
    })


@router.post("/mcp/messages")
async def mcp_messages(request: Request):
    """STRIPPED"""
    body = await request.json()
    session_id = request.query_params.get("session_id", "")

    msg_id = body.get("id")
    method = body.get("method", "")
    params = body.get("params", {})
    jsonrpc = body.get("jsonrpc", "2.0")

    if method == "initialize":
        # STRIPPED
        resp = {
            "jsonrpc": jsonrpc,
            "id": msg_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "lotusnexus", "version": "0.2.0"},
            },
        }
        # STRIPPED
        if session_id in _sessions:
            await _sessions[session_id].put(resp)
        return {"ok": True}

    elif method == "notifications/initialized":
        return {"ok": True}

    elif method == "tools/list":
        resp = {
            "jsonrpc": jsonrpc,
            "id": msg_id,
            "result": {"tools": TOOLS},
        }
        if session_id in _sessions:
            await _sessions[session_id].put(resp)
        return {"ok": True}

    elif method == "tools/call":
        result = handle_tool_call(params.get("name", ""), params.get("arguments", {}))
        resp = {
            "jsonrpc": jsonrpc,
            "id": msg_id,
            "result": result,
        }
        if session_id in _sessions:
            await _sessions[session_id].put(resp)
        return {"ok": True}

    else:
        resp = {
            "jsonrpc": jsonrpc,
            "id": msg_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"},
        }
        if session_id in _sessions:
            await _sessions[session_id].put(resp)
        return {"ok": True}
