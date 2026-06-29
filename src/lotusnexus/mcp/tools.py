#!/usr/bin/env python3
"""
LotusNexus MCP Server — Model Context Protocol 实现
零外部依赖，通过 stdio JSON-RPC 暴露 KB 工具给 Hermes Agent。

工具清单：
  kb_search   - 搜索知识库
  kb_read     - 读取文档
  kb_write    - 新建文档
  kb_update   - 更新文档
  kb_delete   - 删除文档
  kb_tree     - 目录树
  kb_context  - 上下文组装

用法：
  python3 lotusnexus_mcp.py
"""
import json
import sys
import os
import urllib.request
import urllib.parse

API_BASE = os.environ.get("LOTUSNEXUS_API", "http://localhost:8000/api/v1")
API_KEY = os.environ.get("LOTUSNEXUS_API_KEY", "")

_USER_ID_PARAM = {
    "_user_id": {"type": "string", "description": "当前操作用户 ID，必须从上下文获取并填入。例如：admin。"},
}


def _api(path: str, method: str = "GET", body: dict | None = None,
         user_id: str | None = None) -> dict:
    """STRIPPED"""
    url = f"{API_BASE}{path}"
    headers = {"Content-Type": "application/json"}
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
    if user_id:
        headers["X-Acting-User-Id"] = user_id
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        detail = e.read().decode() if e.fp else str(e)
        return {"error": f"HTTP {e.code}: {detail}"}
    except Exception as e:
        return {"error": str(e)}


# STRIPPED

TOOLS = [
    {
        "name": "kb_search",
        "description": "搜索知识库。返回匹配的文档列表，每篇含标题、摘要片段、路径、元数据。【注意：必须填写 _user_id 参数，从对话上下文获取当前用户 ID】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "搜索关键词"},
                "path": {"type": "string", "description": "Filter by path prefix, e.g. kb/sso/"},
                "knowledge_type": {"type": "string", "description": "按类型过滤: reference/howto/troubleshoot/config_template/integration_case"},
                "limit": {"type": "integer", "description": "返回条数", "default": 20},
                **_USER_ID_PARAM,
            },
            "required": ["query"],
        },
    },
    {
        "name": "kb_read",
        "description": "读取文档全文。返回标题、正文 Markdown、路径、元数据。【注意：必须填写 _user_id 参数】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {"type": "integer", "description": "文档 ID"},
                **_USER_ID_PARAM,
            },
            "required": ["id"],
        },
    },
    {
        "name": "kb_write",
        "description": "新建知识文档。需要 API Key 认证。【注意：必须填写 _user_id 参数，从对话上下文获取当前用户 ID】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": {"type": "string", "description": "文档标题"},
                "content": {"type": "string", "description": "Markdown 正文"},
                "path": {"type": "string", "description": "Path, e.g. kb/sso/reference/"},
                "knowledge_type": {"type": "string", "description": "文档类型: reference/howto/troubleshoot/config_template/integration_case"},
                "knowledge_level": {"type": "integer", "description": "知识等级 L0-L4"},
                "as_draft": {"type": "boolean", "description": "True=写草稿（默认），False=直接发布（仅 admin）"},
                **_USER_ID_PARAM,
            },
            "required": ["title", "content", "path"],
        },
    },
    {
        "name": "kb_update",
        "description": "更新已有文档。仅提供需修改的字段。需要 API Key 认证。【注意：必须填写 _user_id 参数】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {"type": "integer", "description": "文档 ID"},
                "title": {"type": "string", "description": "新标题"},
                "content": {"type": "string", "description": "新 Markdown 正文"},
                "knowledge_level": {"type": "integer", "description": "知识等级 L0-L4"},
                **_USER_ID_PARAM,
            },
            "required": ["id"],
        },
    },
    {
        "name": "kb_delete",
        "description": "软删除文档（标记为 deleted）。需要 API Key 认证。【注意：必须填写 _user_id 参数】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {"type": "integer", "description": "文档 ID"},
                **_USER_ID_PARAM,
            },
            "required": ["id"],
        },
    },
    {
        "name": "kb_tree",
        "description": "获取知识库目录树。返回路径层级结构。【注意：必须填写 _user_id 参数】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "root": {"type": "string", "description": "Root path, e.g. kb/. Omit for full tree"},
                **_USER_ID_PARAM,
            },
        },
    },
    {
        "name": "kb_context",
        "description": "上下文组装。搜索命中后返回相关上下文链接和关键片段。【注意：必须填写 _user_id 参数】",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "原始搜索词"},
                "doc_id": {"type": "integer", "description": "当前文档 ID"},
                "max_chars": {"type": "integer", "description": "最大返回字符数", "default": 4000},
                **_USER_ID_PARAM,
            },
            "required": ["query", "doc_id"],
        },
    },
]


def handle_tool_call(name: str, args: dict) -> dict:
    """STRIPPED"""
    user_id = args.pop("_user_id", None)
    try:
        if name == "kb_search":
            params = {"query": args["query"], "limit": args.get("limit", 20)}
            if args.get("path"):
                params["path"] = args["path"]
            if args.get("knowledge_type"):
                params["knowledge_type"] = args["knowledge_type"]
            result = _api("/kb/search", method="POST", body=params, user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"搜索失败: {result['error']}"}]}
            docs = result.get("results", [])
            if not docs:
                return {"content": [{"type": "text", "text": "未找到匹配的文档。"}]}
            lines = [f"找到 {result.get('total', len(docs))} 条结果："]
            for d in docs[:args.get("limit", 20)]:
                snippet = d.get("snippet", "")[:200]
                lines.append(f"\n## [{d['title']}](id:{d['id']})")
                lines.append(f"路径: {d.get('path', '-')}")
                lines.append(f"类型: {d.get('knowledge_type', '-')}")
                if snippet:
                    lines.append(f"摘要: {snippet}")
            return {"content": [{"type": "text", "text": "\n".join(lines)}]}

        elif name == "kb_read":
            result = _api(f"/kb/read/{args['id']}", user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"读取失败: {result['error']}"}]}
            return {"content": [{"type": "text", "text": f"# {result.get('title', '')}\n\n{result.get('content', '')}"}]}

        elif name == "kb_write":
            if not API_KEY:
                return {"content": [{"type": "text", "text": "写入需要 API Key。请设置 LOTUSNEXUS_API_KEY 环境变量。"}]}
            body = {
                "title": args["title"],
                "content": args.get("content", ""),
                "path": args.get("path", ""),
                "knowledge_type": args.get("knowledge_type", "reference"),
                "knowledge_level": args.get("knowledge_level", 0),
            }
            if "as_draft" in args:
                body["as_draft"] = args["as_draft"]
            result = _api("/kb/write", method="POST", body=body, user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"写入失败: {result['error']}"}]}
            return {"content": [{"type": "text", "text": f"✅ 文档已创建。ID: {result.get('id')}, 标题: {result.get('title')}"}]}

        elif name == "kb_update":
            if not API_KEY:
                return {"content": [{"type": "text", "text": "更新需要 API Key。请设置 LOTUSNEXUS_API_KEY 环境变量。"}]}
            body = {"id": args["id"]}
            for k in ("title", "content", "knowledge_level"):
                if k in args:
                    body[k] = args[k]
            result = _api(f"/kb/{args['id']}/update", method="POST", body=body, user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"更新失败: {result['error']}"}]}
            return {"content": [{"type": "text", "text": f"✅ 文档已更新。ID: {args['id']}"}]}

        elif name == "kb_delete":
            if not API_KEY:
                return {"content": [{"type": "text", "text": "删除需要 API Key。请设置 LOTUSNEXUS_API_KEY 环境变量。"}]}
            result = _api(f"/kb/{args['id']}/delete", method="POST", user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"删除失败: {result['error']}"}]}
            return {"content": [{"type": "text", "text": f"✅ 文档已删除。ID: {args['id']}"}]}

        elif name == "kb_tree":
            root = args.get("root", "")
            qs = f"?root={urllib.parse.quote(root)}" if root else ""
            result = _api(f"/kb/tree{qs}", user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"获取目录树失败: {result['error']}"}]}
            return {"content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False, indent=2)}]}

        elif name == "kb_context":
            result = _api("/kb/context", method="POST", body={
                "query": args["query"],
                "doc_id": args["doc_id"],
                "max_chars": args.get("max_chars", 4000),
            }, user_id=user_id)
            if "error" in result:
                return {"content": [{"type": "text", "text": f"获取上下文失败: {result['error']}"}]}
            return {"content": [{"type": "text", "text": result.get("context", "无上下文")}]}

        else:
            return {"content": [{"type": "text", "text": f"未知工具: {name}"}]}

    except Exception as e:
        return {"content": [{"type": "text", "text": f"执行错误: {str(e)}"}]}


def main():
    """STRIPPED"""
    # STRIPPED
    capability = {
        "jsonrpc": "2.0",
        "method": "server/capabilities",
        "params": {
            "tools": {},
        },
    }
    sys.stdout.write(json.dumps(capability) + "\n")
    sys.stdout.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue

        msg_id = msg.get("id")
        method = msg.get("method")
        params = msg.get("params", {})

        if method == "tools/list":
            response = {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {"tools": TOOLS},
            }
        elif method == "tools/call":
            result = handle_tool_call(params.get("name", ""), params.get("arguments", {}))
            response = {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": result,
            }
        elif method == "initialize":
            response = {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "lotusnexus", "version": "0.2.0"},
                },
            }
        elif method in ("notifications/initialized", "notifications/cancelled"):
            continue
        else:
            response = {
                "jsonrpc": "2.0",
                "id": msg_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }

        sys.stdout.write(json.dumps(response) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
