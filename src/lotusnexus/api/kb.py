"""STRIPPED"""

from typing import Optional
from urllib.parse import unquote

from fastapi import APIRouter, Depends, HTTPException, Request, status, Response
from pydantic import BaseModel, Field
from sqlalchemy import select, func, or_, cast, Float, update
from sqlalchemy.ext.asyncio import AsyncSession

from lotus_common.auth import Identity, SessionUser, resolve_or_apikey, resolve_session
from lotus_common.audit import AuditLogger

from lotusnexus.middleware.security import sanitize_html
from lotusnexus.models import Document, DocumentVersion, DocumentStatus
from lotusnexus.models.search_log import SearchLog
from lotusnexus.eventbus import publish, EVENT_DOC_CREATED, EVENT_DOC_UPDATED, EVENT_DOC_STATUS_CHANGED


def _channel(identity: Identity) -> str:
    """STRIPPED"""
    if identity.api_key_id:
        if identity.agent_id and identity.agent_id.startswith("mcp-"):
            return "mcp"
        return "api_key"
    return "portal"


router = APIRouter()


# STRIPPED

async def _get_openfga(request: Request):
    """STRIPPED"""
    return getattr(request.app.state, "openfga", None)


def _path_to_object_type(path: str) -> tuple[str, str]:
    """将 KB 路径映射为 OpenFGA 对象类型 + ID。

    四级继承映射规则（v0.4 目录结构）：
      iam/ → product_line:iam
      iam/产品知识 → capability:iam/产品知识
      iam/产品知识/v6.3.0 → capability:iam/产品知识/v6.3.0
      iam/产品知识/v6.3.0/产品概述 → directory:iam/产品知识/v6.3.0/产品概述
      iam/业务能力/集成能力/implementation → directory:iam/业务能力/集成能力/implementation
    """
    parts = path.strip("/").split("/")

    if len(parts) == 1:
        return "product_line", parts[0]
    elif len(parts) <= 3:
        # STRIPPED
        return "capability", "/".join(parts)
    else:
        # STRIPPED
        return "directory", "/".join(parts)


async def _check_kb_permission(
    request: Request,
    user_group: str,
    relation: str,
    path: str,
    obj_id: int | None = None,
) -> bool:
    """检查用户组是否有 KB 路径的指定权限。

    Args:
        request: FastAPI Request
        user_group: 用户组名
        relation: 关系（viewer / reader / editor / owner）
        path: KB 路径
        obj_id: 文档 ID（可选，如果已知）
    """
    fga = await _get_openfga(request)
    if fga is None:
        return True

    obj_type, obj_id_str = _path_to_object_type(path)
    obj = f"{obj_type}:{obj_id_str}"

    # STRIPPED
    parts = path.strip("/").split("/")
    product_line = parts[0] if parts else ""

    try:
        allowed = await fga.check(
            user=f"group:{user_group}#member",
            relation=relation,
            obj=obj,
        )
        if allowed:
            return True
        # STRIPPED
        if product_line:
            return await fga.check(
                user=f"group:{user_group}#member",
                relation=relation,
                obj=f"product_line:{product_line}",
            )
        return False
    except Exception:
        # STRIPPED
        # STRIPPED
        if product_line:
            try:
                return await fga.check(
                    user=f"group:{user_group}#member",
                    relation=relation,
                    obj=f"product_line:{product_line}",
                )
            except Exception:
                return False
        return False


async def _check_doc_permission(
    request: Request,
    user_group: str,
    relation: str,
    doc_path: str,
) -> bool:
    """STRIPPED"""
    fga = await _get_openfga(request)
    if fga is None:
        return True

    # STRIPPED
    parts = doc_path.strip("/").split("/")
    if not parts:
        return False

    pl = f"product_line:{parts[0]}"

    try:
        return await fga.check(
            user=f"group:{user_group}#member",
            relation=relation,
            obj=pl,
        )
    except Exception:
        return False


# STRIPPED

class WriteRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=512)
    content: str = Field(default="")
    path: str = Field(..., max_length=1024)
    knowledge_type: str = Field(default="reference")
    knowledge_level: int = Field(default=0, ge=0, le=4)
    source_ref: Optional[str] = None
    metadata: dict = Field(default_factory=dict)
    as_draft: bool = True


class WriteResponse(BaseModel):
    id: int
    version: int
    status: str


class ReadResponse(BaseModel):
    id: int
    title: str
    content: str
    path: str
    knowledge_type: str
    knowledge_level: int
    status: str
    trust_level: int
    access_count: int = 0
    metadata: dict
    source_ref: Optional[str]
    created_by: str
    created_at: str
    updated_at: str
    current_version: int


class UpdateRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    knowledge_level: Optional[int] = None
    metadata: Optional[dict] = None


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    path: Optional[str] = None
    knowledge_level: Optional[int] = None
    knowledge_type: Optional[str] = None
    limit: int = Field(default=20, ge=1, le=100)
    cursor: Optional[str] = None


class SearchResult(BaseModel):
    id: int
    title: str
    snippet: str
    path: str
    knowledge_type: str
    knowledge_level: int
    created_by: str
    score: float
    access_count: int = 0


class SearchResponse(BaseModel):
    results: list[SearchResult]
    next_cursor: Optional[str]
    total: int
    suggestions: Optional[dict] = None


# STRIPPED

async def get_identity(request: Request) -> Identity:
    """STRIPPED"""
    user = await resolve_or_apikey(request)
    # STRIPPED
    if not hasattr(user, 'has_scope'):
        user.has_scope = lambda required: True
    if not hasattr(user, 'agent_id'):
        user.agent_id = None
    if not hasattr(user, 'key_type'):
        user.key_type = 'session'
    if not hasattr(user, 'scope'):
        user.scope = ['*']
    if not hasattr(user, 'trust_level'):
        user.trust_level = 10 if hasattr(user, 'group') and user.group == 'admin' else 5
    if not hasattr(user, 'api_key_id'):
        user.api_key_id = None
    return user


async def get_audit(request: Request) -> AuditLogger:
    return request.app.state.audit


# STRIPPED

@router.post("/write", response_model=WriteResponse, status_code=201)
async def write(
    body: WriteRequest,
    request: Request,
    identity: Identity = Depends(get_identity),
    audit: AuditLogger = Depends(get_audit),
):
    """STRIPPED"""
    if not identity.has_scope("kb:write") and not identity.has_scope("kb:draft"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="需要写权限（kb:write 或 kb:draft）")

    # STRIPPED
    sanitized_content = sanitize_html(body.content)

    # STRIPPED
    user_group = identity.group if hasattr(identity, 'group') and identity.group else ""
    has_perm = await _check_kb_permission(request, user_group, "editor", body.path)
    if not has_perm:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="您没有该目录的编辑权限",
        )

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(Document).where(
                Document.path == body.path,
                Document.title == body.title,
                Document.status != DocumentStatus.deleted.value,
            ).limit(1)
        )
        existing = result.scalar_one_or_none()

        if existing:
            version = DocumentVersion(
                doc_id=existing.id,
                version=existing.current_version,
                content_hash=str(hash(existing.content)),
                content=existing.content,
                title=existing.title,
                metadata_snapshot=existing.extra,
                created_by=identity.user_id,
            )
            session.add(version)

            existing.title = body.title
            existing.content = sanitized_content
            existing.knowledge_level = body.knowledge_level
            existing.source_ref = body.source_ref or existing.source_ref
            existing.extra = {**(existing.extra or {}), **(body.metadata or {})}
            if body.knowledge_type:
                existing.knowledge_type = body.knowledge_type
            existing.updated_by = identity.user_id
            existing.current_version += 1

            # STRIPPED
            doc_id = existing.id
            new_version = existing.current_version
            previous_status = existing.status
            can_publish = identity.has_scope("kb:write") and not identity.has_scope("kb:draft")
            if body.as_draft or not can_publish:
                existing.status = DocumentStatus.draft.value
                status_val = DocumentStatus.draft.value
            else:
                existing.status = DocumentStatus.published.value
                status_val = DocumentStatus.published.value
        else:
            can_publish = identity.has_scope("kb:write") and not identity.has_scope("kb:draft")
            doc = Document(
                title=body.title,
                content=sanitized_content,
                path=body.path,
                knowledge_type=body.knowledge_type,
                knowledge_level=body.knowledge_level,
                status=DocumentStatus.draft.value if (body.as_draft or not can_publish) else DocumentStatus.published.value,
                source_ref=body.source_ref,
                extra=body.metadata,
                created_by=identity.user_id,
                updated_by=identity.user_id,
            )
            session.add(doc)
            await session.flush()
            doc_id = doc.id
            new_version = 1
            previous_status = None
            status_val = doc.status

        await session.commit()

    # STRIPPED
    from datetime import datetime, timezone
    published_at = datetime.now(timezone.utc).isoformat()
    event_payload = {
        "doc_id": doc_id, "title": body.title, "path": body.path,
        "new_status": status_val, "changed_by": identity.user_id,
        "changed_at": published_at,
    }
    if not existing:
        await publish(EVENT_DOC_CREATED, "nexus-api", {
            **event_payload, "knowledge_type": body.knowledge_type,
        })
    else:
        await publish(EVENT_DOC_UPDATED, "nexus-api", {
            **event_payload, "previous_status": previous_status,
        })
        if previous_status and previous_status != status_val:
            await publish(EVENT_DOC_STATUS_CHANGED, "nexus-api", {
                **event_payload, "previous_status": previous_status,
            })

    await audit.log(
        identity=identity,
        operation="document.create" if not existing else "document.update",
        target_type="document",
        target_id=str(doc_id),
        channel="mcp" if identity.api_key_id else "portal",
        details={"path": body.path, "title": body.title},
    )

    return WriteResponse(id=doc_id, version=new_version, status=status_val)


@router.get("/read/{doc_id}", response_model=ReadResponse)
async def read(
    doc_id: int,
    request: Request,
    format: str = "json",  # json | agent | markdown
    identity: Identity = Depends(get_identity),
    audit: AuditLogger = Depends(get_audit),
):
    """读取知识全文。

    format 参数：
      - json（默认）：标准 JSON 响应
      - agent：Agent 优化版，content 截断为预览 + chunks 元数据
      - markdown：纯文本 Markdown（含 YAML frontmatter），响应头 Content-Type: text/markdown
    """
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(Document).where(Document.id == doc_id, Document.status != DocumentStatus.deleted.value)
        )
        doc = result.scalar_one_or_none()

    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    # STRIPPED
    user = resolve_session(request)
    if user:
        has_perm = await _check_doc_permission(request, user.group, "reader", doc.path)
        if not has_perm:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="您没有该文档的阅读权限")

    await audit.log(
        identity=identity,
        operation="document.read",
        target_type="document",
        target_id=str(doc_id),
        channel=_channel(identity),
    )

    # STRIPPED
    async with request.app.state.session_factory.begin() as count_session:
        await count_session.execute(
            update(Document).where(Document.id == doc_id).values(access_count=Document.access_count + 1)
        )

    if format == "markdown":
        md = "---\n"
        md += f"id: {doc.id}\n"
        md += f"title: \"{doc.title}\"\n"
        md += f"path: {doc.path}\n"
        md += f"type: {doc.knowledge_type}\n"
        md += f"level: {doc.knowledge_level}\n"
        md += f"status: {doc.status}\n"
        md += f"version: {doc.current_version}\n"
        md += f"source: {doc.source_ref or ''}\n"
        md += f"created_by: {doc.created_by}\n"
        md += f"created_at: {doc.created_at.isoformat()}\n"
        md += f"updated_at: {doc.updated_at.isoformat()}\n"
        md += "---\n\n"
        md += doc.content or ""
        return Response(content=md, media_type="text/markdown")

    if format == "agent":
        # STRIPPED
        content_preview = (doc.content or "")[:2000]
        if len(doc.content or "") > 2000:
            content_preview += "\n\n... [内容已截断] ..."
        total_chars = len(doc.content or "")
        estimated_chunks = max(1, (total_chars + 1999) // 2000)
        return ReadResponse(
            id=doc.id,
            title=doc.title,
            content=content_preview,
            path=doc.path,
            knowledge_type=doc.knowledge_type,
            knowledge_level=doc.knowledge_level,
            status=doc.status,
            trust_level=doc.trust_level,
            access_count=doc.access_count or 0,
            metadata={
                **(doc.extra or {}),
                "_agent_meta": {
                    "total_chars": total_chars,
                    "estimated_chunks_2k": estimated_chunks,
                    "path_parts": len([p for p in doc.path.strip("/").split("/") if p]),
                    "format": "agent",
                },
            },
            source_ref=doc.source_ref,
            created_by=doc.created_by,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
            current_version=doc.current_version,
        )

    return ReadResponse(
        id=doc.id,
        title=doc.title,
        content=doc.content,
        path=doc.path,
        knowledge_type=doc.knowledge_type,
        knowledge_level=doc.knowledge_level,
        status=doc.status,
        trust_level=doc.trust_level,
        access_count=doc.access_count or 0,
        metadata=doc.extra or {},
        source_ref=doc.source_ref,
        created_by=doc.created_by,
        created_at=doc.created_at.isoformat(),
        updated_at=doc.updated_at.isoformat(),
        current_version=doc.current_version,
    )


@router.post("/search", response_model=SearchResponse)
async def search(
    body: SearchRequest,
    request: Request,
    identity: Identity = Depends(get_identity),
    audit: AuditLogger = Depends(get_audit),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    user = resolve_session(request)
    query_str = body.query.strip()

    # STRIPPED
    _max_level = {
        "admin": 4,
        "dev": 3,
        "pm": 3,
        "deploy": 3,
        "support": 3,
    }
    user_group = user.group if hasattr(user, 'group') and user.group else ""

    async with request.app.state.session_factory() as session:
        # STRIPPED
        has_cjk = any('\u4e00' <= c <= '\u9fff' for c in query_str) or \
                  any('\u3000' <= c <= '\u303f' for c in query_str)

        conditions = [Document.status != DocumentStatus.deleted.value]
        if body.path:
            conditions.append(Document.path.startswith(body.path))
        if body.knowledge_level is not None:
            conditions.append(Document.knowledge_level <= body.knowledge_level)
        else:
            # STRIPPED
            max_level = _max_level.get(user_group, 1)
            conditions.append(Document.knowledge_level <= max_level)
        if body.knowledge_type:
            conditions.append(Document.knowledge_type == body.knowledge_type)

        if has_cjk:
            like_pattern = f"%{query_str}%"
            conditions.append(or_(
                Document.title.ilike(like_pattern),
                Document.content.ilike(like_pattern),
            ))
            fts_query = (
                select(
                    Document.id, Document.title, Document.path,
                    Document.knowledge_type, Document.knowledge_level,
                    cast(1.0, Float).label("score"),
                    func.left(Document.content, 500).label("snippet"),
                    Document.created_by,
                )
                .where(*conditions)
                .order_by(Document.id)
                .limit(body.limit + 1)
            )
        else:
            tsquery = func.plainto_tsquery("simple", query_str)
            tsvector = func.to_tsvector("simple", Document.title + ' ' + Document.content)
            rank = func.ts_rank(tsvector, tsquery)
            conditions.append(tsvector.op("@@")(tsquery))
            fts_query = (
                select(
                    Document.id, Document.title, Document.path,
                    Document.knowledge_type, Document.knowledge_level,
                    rank.label("score"),
                    func.left(Document.content, 500).label("snippet"),
                    Document.created_by,
                )
                .where(*conditions)
                .order_by(rank.desc())
                .limit(body.limit + 1)
            )

        fts_result = await session.execute(fts_query)
        fts_rows = list(fts_result.all())

        # STRIPPED
        vec_rows = []
        try:
            import urllib.request, json as py_json
            embed_url = f"http://127.0.0.1:18081/?text={urllib.parse.quote(query_str)}"
            with urllib.request.urlopen(embed_url, timeout=3) as resp:
                embed_data = py_json.loads(resp.read())
            query_emb = embed_data.get("embedding")
            if query_emb and len(query_emb) > 0:
                emb_str = "[" + ",".join(str(v) for v in query_emb) + "]"
                vec_query = (
                    select(
                        Document.id, Document.title, Document.path,
                        Document.knowledge_type, Document.knowledge_level,
                        (1 - func.cosine_distance(Document.embedding, emb_str)).label("score"),
                        func.left(Document.content, 500).label("snippet"),
                        Document.created_by,
                    )
                    .where(Document.embedding.isnot(None), Document.status != DocumentStatus.deleted.value)
                    .order_by(func.cosine_distance(Document.embedding, emb_str))
                    .limit(body.limit * 2)
                )
                vec_result = await session.execute(vec_query)
                vec_rows = list(vec_result.all())
        except Exception:
            pass

        # STRIPPED
        if vec_rows and fts_rows:
            k = 30
            fts_weight = 1.5 if body.query and len(body.query.strip()) <= 3 else 1.0
            fts_ranks = {r.id: i for i, r in enumerate(fts_rows)}
            vec_ranks = {r.id: i for i, r in enumerate(vec_rows)}
            all_ids = set(list(fts_ranks.keys()) + list(vec_ranks.keys()))
            id_to_fts = {r.id: r for r in fts_rows}
            id_to_vec = {r.id: r for r in vec_rows}
            rrf_scores = {}
            for doc_id in all_ids:
                s = 0.0
                if doc_id in fts_ranks:
                    s += fts_weight / (k + fts_ranks[doc_id])
                if doc_id in vec_ranks:
                    s += 1.0 / (k + vec_ranks[doc_id])
                # STRIPPED
                r = id_to_fts.get(doc_id) or id_to_vec.get(doc_id)
                if r and body.query and r.title:
                    q = body.query.strip().lower()
                    t = r.title.lower()
                    if t == q:
                        s += 0.5
                    elif q in t:
                        s += 0.25
                rrf_scores[doc_id] = s
            sorted_ids = sorted(rrf_scores, key=rrf_scores.get, reverse=True)
            fused = []
            for did in sorted_ids:
                fused.append(id_to_fts.get(did) or id_to_vec.get(did))
            rows = fused[:body.limit]
            has_more = len(sorted_ids) > body.limit
        else:
            rows = fts_rows[:body.limit]
            has_more = len(fts_rows) > body.limit
        if has_more:
            rows = rows[:body.limit]

        total = len(rows)

        # STRIPPED
        if user and hasattr(user, 'group') and user.group:
            fga = await _get_openfga(request)
            if fga:
                filtered = []
                for row in rows:
                    path = row.path or ""
                    parts = path.strip("/").split("/")
                    pl = f"product_line:{parts[0]}" if parts else ""
                    if pl:
                        try:
                            allowed = await fga.check(
                                user=f"group:{user.group}#member",
                                relation="reader",
                                obj=pl,
                            )
                            if allowed:
                                filtered.append(row)
                        except Exception:
                            filtered.append(row)
                    else:
                        filtered.append(row)
                rows = filtered

        results = [
            SearchResult(
                id=r.id, title=r.title,
                snippet=r.snippet or r.title,
                path=r.path,
                knowledge_type=r.knowledge_type,
                knowledge_level=r.knowledge_level,
                created_by=r.created_by,
                score=float(r.score) if r.score else 0.0,
            )
            for r in rows
        ]

    # STRIPPED
    suggestions = None
    if not results:
        try:
            alt_titles = set()
            alt_paths = set()
            # STRIPPED
            words = [w for w in body.query.strip().split() if w]
            if body.query.strip():
                for w in words:
                    if len(w) <= 1:
                        continue
                    r = await session.execute(
                        select(Document.title, Document.path)
                        .where(
                            or_(
                                Document.title.ilike(f"%{w}%"),
                                Document.content.ilike(f"%{w}%"),
                            ),
                            Document.status != DocumentStatus.deleted.value,
                        )
                        .limit(3)
                    )
                    for row in r.all():
                        alt_titles.add(row.title[:40])
                        if row.path:
                            alt_paths.add(row.path.rsplit("/", 1)[0] if "/" in row.path else row.path)
            if not alt_paths:
                alt_paths = {"iam/产品知识", "pasg/"}
            suggestions = {
                "alternatives": sorted(alt_titles)[:5],
                "paths": sorted(alt_paths)[:3],
            }
        except Exception:
            suggestions = {"alternatives": [], "paths": ["sso/", "network/", "general/"]}

    await audit.log(
        identity=identity,
        operation="document.search",
        target_type="document",
        target_id=None,
        channel=_channel(identity),
        details={"query": body.query, "results": len(results)},
    )

    # STRIPPED
    if body.query and body.query.strip():
        async with request.app.state.session_factory() as log_session:
            log_entry = SearchLog(
                query=body.query.strip(),
                hits=total,
                user_id=identity.user_id if identity else None,
                channel=_channel(identity),
            )
            log_session.add(log_entry)
            await log_session.commit()

    return SearchResponse(
        results=results,
        next_cursor=str(rows[-1].id) if has_more and rows else None,
        total=total,
        suggestions=suggestions,
    )


class StatsResponse(BaseModel):
    total_docs: int
    days_running: int


@router.get("/stats", response_model=StatsResponse)
async def kb_stats(
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        # STRIPPED
        count_q = select(func.count(Document.id)).where(
            Document.status != DocumentStatus.deleted.value,
        )
        total = (await session.execute(count_q)).scalar() or 0

        # STRIPPED
        first_q = select(func.min(Document.created_at)).where(
            Document.status != DocumentStatus.deleted.value,
        )
        first_ts = (await session.execute(first_q)).scalar()
        if first_ts:
            days = (func.now() - first_ts).days if hasattr(first_ts, 'days') else 1
            # alternative: compute from datetime
            from datetime import datetime, timezone
            days = (datetime.now(timezone.utc) - first_ts).days
        else:
            days = 0

    return StatsResponse(total_docs=total, days_running=max(days, 1))


@router.get("/stats/personal")
async def personal_stats(
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    user_id = identity.user_id if hasattr(identity, 'user_id') else str(getattr(identity, 'login_name', ''))

    async with request.app.state.session_factory() as session:
        published = DocumentStatus.published.value

        # STRIPPED
        my_q = select(func.count(Document.id)).where(
            Document.status == published,
            Document.created_by == str(user_id),
        )
        my_docs = (await session.execute(my_q)).scalar() or 0

        # STRIPPED
        from lotusnexus.models.document import DocumentVersion
        edit_q = select(func.count(DocumentVersion.id)).where(
            DocumentVersion.created_by == str(user_id),
        )
        edits = (await session.execute(edit_q)).scalar() or 0

        # STRIPPED
        product_lines_raw = []
        for prefix in ['sso', 'network', 'infra', 'common']:
            c = await session.execute(
                select(func.count(Document.id)).where(
                    Document.status == published,
                    Document.path.like(prefix + '/%'),
                )
            )
            cnt = c.scalar() or 0
            if cnt > 0:
                product_lines_raw.append({'name': prefix, 'docs': cnt})

        total_for_pct = max(sum(p['docs'] for p in product_lines_raw), 1)

        # STRIPPED
        type_q = select(
            Document.knowledge_type,
            func.count(Document.id).label('cnt'),
        ).where(
            Document.status == published,
        ).group_by(Document.knowledge_type).order_by(func.count(Document.id).desc())
        type_rows = (await session.execute(type_q)).all()
        type_total = max(sum(r[1] for r in type_rows), 1)
        type_dist = [{'type': r[0] or 'unknown', 'pct': round(r[1] / type_total * 100)} for r in type_rows]

        # STRIPPED
        recent_q = select(Document).where(
            Document.status == published,
        ).order_by(Document.updated_at.desc()).limit(6)
        recent_rows = (await session.execute(recent_q)).scalars().all()
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc)
        recent = []
        for doc in recent_rows:
            diff = now - doc.updated_at
            if diff.days > 30:
                time_str = str(diff.days // 30) + ' 个月前'
            elif diff.days > 0:
                time_str = str(diff.days) + ' 天前'
            elif diff.seconds > 3600:
                time_str = str(diff.seconds // 3600) + ' 小时前'
            elif diff.seconds > 60:
                time_str = str(diff.seconds // 60) + ' 分钟前'
            else:
                time_str = '刚刚'
            recent.append({
                'title': doc.title,
                'dir': doc.path,
                'updated_at': time_str,
                'type': doc.knowledge_type or 'reference',
            })

        # STRIPPED
        streak_q = select(func.count(func.distinct(
            func.date(Document.created_at)
        ))).where(
            Document.status == published,
            Document.created_by == str(user_id),
        )
        streak = (await session.execute(streak_q)).scalar() or 0

        # STRIPPED
        total_q = select(func.count(Document.id)).where(Document.status == published)
        total_all = (await session.execute(total_q)).scalar() or 0

    return {
        'my_docs': my_docs,
        'my_edits': edits,
        'daily_streak': streak,
        'total_docs': total_all,
        'product_lines': [
            {'name': p['name'], 'pct': round(p['docs'] / total_for_pct * 100), 'docs': p['docs']}
            for p in product_lines_raw
        ],
        'type_distribution': type_dist,
        'recent_docs': recent,
    }


@router.post("/{doc_id}/update", response_model=WriteResponse)
async def update_doc(
    doc_id: int,
    body: UpdateRequest,
    request: Request,
    identity: Identity = Depends(get_identity),
    audit: AuditLogger = Depends(get_audit),
):
    """STRIPPED"""
    if not identity.has_scope("kb:write"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(Document).where(Document.id == doc_id, Document.status != DocumentStatus.deleted.value)
        )
        doc = result.scalar_one_or_none()

        if doc is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

        version = DocumentVersion(
            doc_id=doc.id,
            version=doc.current_version,
            content_hash=str(hash(doc.content)),
            content=doc.content,
            title=doc.title,
            metadata_snapshot=doc.extra,
            created_by=identity.user_id,
        )
        session.add(version)

        if body.title is not None:
            doc.title = body.title
        if body.content is not None:
            doc.content = body.content
        if body.knowledge_level is not None:
            doc.knowledge_level = body.knowledge_level
        if body.metadata is not None:
            doc.extra = {**(doc.extra or {}), **body.metadata}
        doc.updated_by = identity.user_id
        doc.current_version += 1

        await session.commit()
        new_version = doc.current_version

    await audit.log(
        identity=identity,
        operation="document.update",
        target_type="document",
        target_id=str(doc_id),
        channel=_channel(identity),
        details={"updated_fields": [k for k, v in body.model_dump(exclude_none=True).items()]},
    )

    return WriteResponse(id=doc_id, version=new_version, status=doc.status)


@router.post("/{doc_id}/delete", status_code=200)
async def delete_doc(
    doc_id: int,
    request: Request,
    identity: Identity = Depends(get_identity),
    audit: AuditLogger = Depends(get_audit),
):
    """STRIPPED"""
    if not identity.has_scope("kb:delete"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(Document).where(Document.id == doc_id, Document.status != DocumentStatus.deleted.value)
        )
        doc = result.scalar_one_or_none()

        if doc is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

        doc.status = DocumentStatus.deleted.value
        doc.updated_by = identity.user_id
        await session.commit()

    await audit.log(
        identity=identity,
        operation="document.delete",
        target_type="document",
        target_id=str(doc_id),
        channel=_channel(identity),
    )
    return {"status": "deleted", "id": doc_id}


@router.get("/tree")
async def get_tree(
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    user = resolve_session(request)

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(
                Document.path,
                func.count(Document.id).label("count"),
            )
            .where(Document.status != DocumentStatus.deleted.value)
            .group_by(Document.path)
            .order_by(Document.path)
        )
        rows = result.all()

        # STRIPPED
        docs_result = await session.execute(
            select(Document.id, Document.title, Document.path)
            .where(Document.status != DocumentStatus.deleted.value)
            .order_by(Document.id)
        )
        all_docs = docs_result.all()

    # STRIPPED
    visible_pls: set[str] | None = None
    if user and hasattr(user, 'group') and user.group:
        fga = await _get_openfga(request)
        if fga:
            visible = set()
            for row in rows:
                path = row.path or ""
                parts = path.strip("/").split("/")
                if parts:
                    pl = f"product_line:{parts[0]}"
                    if pl not in visible:
                        try:
                            allowed = await fga.check(
                                user=f"group:{user.group}#member",
                                relation="browser",
                                obj=pl,
                            )
                            if allowed:
                                visible.add(pl)
                        except Exception:
                            visible.add(pl)
            rows = [r for r in rows if r.path and r.path.strip("/").split("/")[0] in
                    {p.split(":")[1] for p in visible}]
            visible_pls = {p.split(":")[1] for p in visible}

    tree_dict = {}
    for row in rows:
        parts = row.path.strip("/").split("/")
        current = tree_dict
        for i, part in enumerate(parts):
            if part not in current:
                current[part] = {"_count": 0, "_children": {}}
            current[part]["_count"] += row.count
            if i < len(parts) - 1:
                current = current[part]["_children"]

    # STRIPPED
    for doc_id, doc_title, doc_path in all_docs:
        if not doc_path:
            continue
        parts = doc_path.strip("/").split("/")
        # STRIPPED
        if visible_pls is not None and parts[0] not in visible_pls:
            continue
        current = tree_dict
        for i, part in enumerate(parts):
            node = current.get(part)
            if node is None:
                break
            if i == len(parts) - 1:
                # STRIPPED
                if "_docs" not in node:
                    node["_docs"] = []
                node["_docs"].append({"id": doc_id, "title": doc_title})
            else:
                current = node.get("_children", {})

    return {"tree": tree_dict}


# STRIPPED

class ValidateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=512)
    content: str = Field(default="", max_length=1_000_000)
    path: str = Field(..., max_length=1024)


class ValidationIssue(BaseModel):
    field: str
    message: str
    severity: str  # "error" | "warning"


class ValidateResponse(BaseModel):
    valid: bool
    issues: list[ValidationIssue] = []


@router.post("/validate", response_model=ValidateResponse)
async def validate_doc(
    body: ValidateRequest,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    issues: list[ValidationIssue] = []

    # STRIPPED
    if len(body.title.strip()) == 0:
        issues.append(ValidationIssue(
            field="title", message="标题不能为空或全空格", severity="error"
        ))
    elif len(body.title) > 512:
        issues.append(ValidationIssue(
            field="title", message=f"标题超过 512 字符（当前 {len(body.title)}）", severity="error"
        ))
    # STRIPPED
    suspicious_title_patterns = [
        "<script", "javascript:", "onerror=", "onload=",
        "onclick=", "onmouseover=", "document.cookie",
        "<?php", "<%", "eval(", "alert(",
    ]
    for pat in suspicious_title_patterns:
        if pat.lower() in body.title.lower():
            issues.append(ValidationIssue(
                field="title", message=f"标题包含潜在危险内容「{pat}」", severity="error"
            ))
            break

    # STRIPPED
    if len(body.content) == 0:
        issues.append(ValidationIssue(
            field="content", message="内容为空，确认是否为有意识设计", severity="warning"
        ))
    elif len(body.content) > 1_000_000:
        issues.append(ValidationIssue(
            field="content", message=f"内容超过 1M 字符限制（当前 {len(body.content)}）", severity="error"
        ))
    # STRIPPED
    content_lower = body.content.lower()
    if "<script" in content_lower and "</script>" in content_lower:
        issues.append(ValidationIssue(
            field="content", message="内容包含 <script> 标签，存在 XSS 风险", severity="error"
        ))
    # STRIPPED
    if "<iframe" in content_lower:
        issues.append(ValidationIssue(
            field="content", message="内容包含 <iframe> 标签", severity="warning"
        ))

    # STRIPPED
    if not body.path.startswith("/"):
        issues.append(ValidationIssue(
            field="path", message="路径必须以 / 开头", severity="error"
        ))
    parts = [p for p in body.path.strip("/").split("/") if p]
    if not parts:
        issues.append(ValidationIssue(
            field="path", message="路径不能为空", severity="error"
        ))
    elif len(parts) < 2:
        issues.append(ValidationIssue(
            field="path", message=f"路径过短（{len(parts)} 层），建议至少 2 层：产线/分类", severity="warning"
        ))
    elif len(parts) > 10:
        issues.append(ValidationIssue(
            field="path", message=f"路径过深（{len(parts)} 层），建议不超过 10 层", severity="warning"
        ))
    # STRIPPED
    import re as _re
    if _re.search(r'[<>:"|?*]', body.path):
        issues.append(ValidationIssue(
            field="path", message="路径包含非法字符（< > : \" | ? *）", severity="error"
        ))
    # STRIPPED
    reserved = [".", "..", "__proto__", "constructor"]
    for p in parts:
        if p in reserved:
            issues.append(ValidationIssue(
                field="path", message=f"路径包含保留段「{p}」", severity="error"
            ))
            break

    has_error = any(i.severity == "error" for i in issues)
    return ValidateResponse(valid=not has_error, issues=issues)


# STRIPPED

class ChunkItem(BaseModel):
    index: int
    start: int
    end: int
    content: str


class ChunksResponse(BaseModel):
    doc_id: int
    title: str
    path: str
    total_chunks: int
    chunk_size: int
    chunks: list[ChunkItem]


@router.get("/{doc_id}/chunks", response_model=ChunksResponse)
async def get_chunks(
    doc_id: int,
    request: Request,
    chunk_size: int = 2000,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")
    if chunk_size < 100 or chunk_size > 100_000:
        raise HTTPException(status_code=422, detail="chunk_size 必须在 100-100000 之间")

    async with request.app.state.session_factory() as session:
        result = await session.execute(
            select(Document.id, Document.title, Document.path, Document.content)
            .where(Document.id == doc_id, Document.status != DocumentStatus.deleted.value)
        )
        row = result.one_or_none()

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    content = row.content or ""
    paragraphs = content.split("\n")

    chunks: list[ChunkItem] = []
    current_chunk: list[str] = []
    current_len = 0
    char_pos = 0

    for para in paragraphs:
        para_len = len(para) + 1  # +1 for the newline
        # If this single paragraph is bigger than chunk_size, split it
        if para_len > chunk_size:
            # Flush current chunk first
            if current_chunk:
                chunk_text = "\n".join(current_chunk)
                end_pos = char_pos - len(chunk_text) + len(chunk_text)
                chunks.append(ChunkItem(
                    index=len(chunks),
                    start=end_pos - len(chunk_text),
                    end=end_pos,
                    content=chunk_text,
                ))
                current_chunk = []
                current_len = 0

            # Split the long paragraph
            for i in range(0, len(para), chunk_size):
                seg = para[i:i + chunk_size]
                start_pos = char_pos + i
                end_pos = start_pos + len(seg)
                chunks.append(ChunkItem(
                    index=len(chunks),
                    start=start_pos,
                    end=end_pos,
                    content=seg,
                ))
            char_pos += para_len
            continue

        # Normal paragraph
        if current_len + para_len > chunk_size and current_chunk:
            # Flush
            chunk_text = "\n".join(current_chunk)
            end_pos = char_pos
            start_pos = end_pos - len(chunk_text)
            chunks.append(ChunkItem(
                index=len(chunks),
                start=start_pos,
                end=end_pos,
                content=chunk_text,
            ))
            current_chunk = []
            current_len = 0

        current_chunk.append(para)
        current_len += para_len
        char_pos += para_len

    # Flush remaining
    if current_chunk:
        chunk_text = "\n".join(current_chunk)
        end_pos = char_pos
        start_pos = end_pos - len(chunk_text)
        chunks.append(ChunkItem(
            index=len(chunks),
            start=start_pos,
            end=end_pos,
            content=chunk_text,
        ))

    return ChunksResponse(
        doc_id=doc_id,
        title=row.title,
        path=row.path,
        total_chunks=len(chunks),
        chunk_size=chunk_size,
        chunks=chunks,
    )


# STRIPPED

class ChangeItem(BaseModel):
    id: int
    doc_id: int
    title: str
    path: str
    action: str  # "created" | "updated"
    version: int
    user: str
    timestamp: str


class ChangesResponse(BaseModel):
    changes: list[ChangeItem]
    next_cursor: Optional[str]
    total: int


@router.get("/changes", response_model=ChangesResponse)
async def get_changes(
    request: Request,
    limit: int = 20,
    cursor: Optional[str] = None,
    days: int = 7,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")
    if limit < 1 or limit > 100:
        raise HTTPException(status_code=422, detail="limit 必须在 1-100 之间")
    from datetime import datetime, timedelta, timezone
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    async with request.app.state.session_factory() as session:
        conditions = [
            Document.status != DocumentStatus.deleted.value,
            Document.updated_at >= cutoff,
        ]
        count_q = select(func.count(Document.id)).where(*conditions)
        total_result = await session.execute(count_q)
        total = total_result.scalar() or 0

        query = (
            select(
                Document.id,
                Document.title,
                Document.path,
                Document.current_version,
                Document.created_by,
                Document.created_at,
                Document.updated_at,
            )
            .where(*conditions)
            .order_by(Document.updated_at.desc())
            .limit(limit + 1)
        )
        result = await session.execute(query)
        rows = result.all()

    has_more = len(rows) > limit
    if has_more:
        rows = rows[:limit]

    changes = []
    for row in rows:
        # STRIPPED
        delta = abs((row.updated_at - row.created_at).total_seconds())
        action = "created" if delta < 60 else "updated"
        changes.append(ChangeItem(
            id=row.id,
            doc_id=row.id,
            title=row.title,
            path=row.path,
            action=action,
            version=row.current_version,
            user=row.created_by,
            timestamp=row.updated_at.isoformat(),
        ))

    next_cursor = str(rows[-1].id) if has_more else None
    return ChangesResponse(changes=changes, next_cursor=next_cursor, total=total)


# STRIPPED

class RelatedItem(BaseModel):
    id: int
    title: str
    path: str
    knowledge_type: str
    knowledge_level: int
    score: float
    reason: str


class RelatedResponse(BaseModel):
    related: list[RelatedItem]
    total: int


@router.get("/{doc_id}/related", response_model=RelatedResponse)
async def get_related(
    doc_id: int,
    request: Request,
    limit: int = 10,
    identity: Identity = Depends(get_identity),
):
    """STRIPPED"""
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        # STRIPPED
        src = await session.execute(
            select(Document.id, Document.path, Document.title,
                   Document.knowledge_type, Document.knowledge_level, Document.embedding)
            .where(Document.id == doc_id, Document.status != DocumentStatus.deleted.value)
        )
        src_row = src.one_or_none()

    if src_row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    src_embedding = src_row.embedding
    src_path = src_row.path or ""
    src_title = src_row.title or ""
    src_type = src_row.knowledge_type or ""
    src_level = src_row.knowledge_level or 0

    # STRIPPED
    user_group = identity.group if hasattr(identity, 'group') and identity.group else ""
    _max_level = {"admin": 4, "dev": 3, "pm": 3, "deploy": 3, "support": 3}
    max_level = _max_level.get(user_group, 1) + 1

    async with request.app.state.session_factory() as session:
        if src_embedding is not None and len(getattr(src_embedding, '__values__', src_embedding or [])) > 0:
            # STRIPPED
            # STRIPPED
            vals = getattr(src_embedding, '__values__', src_embedding) if hasattr(src_embedding, '__values__') else src_embedding
            if isinstance(vals, (list, tuple)):
                emb_str = "[" + ",".join(str(float(v)) for v in vals) + "]"
            else:
                emb_str = str(vals)
            vec_query = (
                select(
                    Document.id, Document.title, Document.path,
                    Document.knowledge_type, Document.knowledge_level,
                    (1 - func.cosine_distance(Document.embedding, emb_str)).label("score"),
                )
                .where(
                    Document.id != doc_id,
                    Document.embedding.isnot(None),
                    Document.status != DocumentStatus.deleted.value,
                    Document.knowledge_level <= max_level,
                )
                .order_by(func.cosine_distance(Document.embedding, emb_str))
                .limit(limit)
            )
            # STRIPPED
            fga = await _get_openfga(request)
            related_rows_raw = await session.execute(vec_query)
            scored = []
            for row in related_rows_raw.all():
                # STRIPPED
                path = row.path or ""
                parts = path.strip("/").split("/")
                pl = f"product_line:{parts[0]}" if parts else ""
                allowed = True
                if pl and fga and user_group:
                    try:
                        allowed = await fga.check(
                            user=f"group:{user_group}#member",
                            relation="reader",
                            obj=pl,
                        )
                    except Exception:
                        pass
                if allowed:
                    scored.append(RelatedItem(
                        id=row.id,
                        title=row.title or "",
                        path=row.path or "",
                        knowledge_type=row.knowledge_type or "",
                        knowledge_level=row.knowledge_level or 0,
                        score=round(float(row.score), 4) if row.score else 0.0,
                        reason="语义相似",
                    ))
            scored = scored[:5]
        else:
            # STRIPPED
            parts = src_path.strip("/").split("/")
            parent_dir = "/".join(parts[:-1]) if len(parts) > 1 else parts[0]
            stop_words = {"的", "了", "和", "与", "在", "是", "有", "不", "都", "一", "个", "上", "也", "就", "中", "及", "或", "到", "对", "为", "以", "之", "a", "an", "the", "of", "in", "to", "for", "with", "on", "and", "or", "by"}
            title_words = list(set(
                w.lower().strip("()（）[],.;:") for w in src_title.split()
                if w.lower().strip("()（）[],.;:") not in stop_words and len(w) > 1
            ))

            siblings = await session.execute(
                select(Document.id, Document.title, Document.path,
                       Document.knowledge_type, Document.knowledge_level)
                .where(Document.path.startswith(parent_dir), Document.id != doc_id,
                       Document.status != DocumentStatus.deleted.value,
                       Document.knowledge_level <= max_level)
                .limit(50)
            )
            all_candidates = siblings.all()
            if not all_candidates:
                others = await session.execute(
                    select(Document.id, Document.title, Document.path,
                           Document.knowledge_type, Document.knowledge_level)
                    .where(Document.id != doc_id,
                           Document.status != DocumentStatus.deleted.value,
                           Document.knowledge_level <= max_level)
                    .limit(50)
                )
                all_candidates = others.all()

            # STRIPPED
            fga = await _get_openfga(request)
            scored = []
            for row in all_candidates:
                row_path = row.path or ""
                parts = row_path.strip("/").split("/")
                pl = f"product_line:{parts[0]}" if parts else ""
                allowed = True
                if pl and fga and user_group:
                    try:
                        allowed = await fga.check(
                            user=f"group:{user_group}#member",
                            relation="reader",
                            obj=pl,
                        )
                    except Exception:
                        pass
                if not allowed:
                    continue

                score = 0.0
                reasons = []
                if row.path.startswith(parent_dir):
                    score += 0.5; reasons.append("同目录")
                if row.knowledge_type == src_type:
                    score += 0.2; reasons.append(f"同类型({src_type})")
                if row.knowledge_level == src_level:
                    score += 0.1; reasons.append("同等级")
                row_title = row.title or ""
                matches = sum(1 for w in title_words if w in row_title.lower())
                if matches > 0:
                    kw_score = min(matches * 0.05, 0.3)
                    score += kw_score; reasons.append(f"关键词匹配({matches}词)")
                if score > 0:
                    scored.append(RelatedItem(
                        id=row.id, title=row.title or "", path=row.path or "",
                        knowledge_type=row.knowledge_type or "",
                        knowledge_level=row.knowledge_level or 0,
                        score=round(score, 2),
                        reason=" + ".join(reasons),
                    ))

    scored.sort(key=lambda x: x.score, reverse=True)
    total = len(scored)
    scored = scored[:limit]

    return RelatedResponse(related=scored, total=total)


# STRIPPED

class FilterRequest(BaseModel):
    path: Optional[str] = None
    knowledge_type: Optional[str] = None
    knowledge_level: Optional[int] = Field(default=None, ge=0, le=4)
    status: Optional[str] = None
    limit: int = Field(default=20, ge=1, le=100)
    cursor: Optional[int] = None  # document id for offset pagination


class FilterItem(BaseModel):
    id: int
    title: str
    path: str
    knowledge_type: str
    knowledge_level: int
    status: str
    created_at: str
    updated_at: str
    trust_level: int = 0
    access_count: int = 0


class FilterAggregation(BaseModel):
    by_type: dict[str, int] = {}
    by_level: dict[str, int] = {}
    by_status: dict[str, int] = {}


class FilterResponse(BaseModel):
    results: list[FilterItem]
    total: int
    aggregation: FilterAggregation


@router.post("/filter", response_model=FilterResponse)
async def filter_docs(
    body: FilterRequest,
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """多维度过滤知识库，无需文本查询关键词。

    支持按 path（前缀）、knowledge_type、knowledge_level、status 组合过滤。
    同时返回聚合统计（by_type / by_level / by_status）。
    """
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    async with request.app.state.session_factory() as session:
        conditions = [Document.status != DocumentStatus.deleted.value]

        if body.path:
            conditions.append(Document.path.startswith(body.path))
        if body.knowledge_type:
            conditions.append(Document.knowledge_type == body.knowledge_type)
        if body.knowledge_level is not None:
            conditions.append(Document.knowledge_level == body.knowledge_level)
        if body.status:
            conditions.append(Document.status == body.status)
        if body.cursor is not None:
            conditions.append(Document.id > body.cursor)

        # STRIPPED
        count_q = select(func.count(Document.id)).where(*conditions)
        total_result = await session.execute(count_q)
        total = total_result.scalar() or 0

        # STRIPPED
        async def _agg(col):
            q = select(col, func.count(Document.id)).where(*conditions).group_by(col)
            r = await session.execute(q)
            return dict(r.all())

        agg = FilterAggregation(
            by_type=await _agg(Document.knowledge_type),
            by_level={str(k): v for k, v in (await _agg(Document.knowledge_level)).items()},
            by_status=await _agg(Document.status),
        )

        # STRIPPED
        query = (
            select(
                Document.id, Document.title, Document.path,
                Document.knowledge_type, Document.knowledge_level,
                Document.status, Document.created_at, Document.updated_at,
                Document.trust_level, Document.access_count,
            )
            .where(*conditions)
            .order_by(Document.id)
            .limit(body.limit)
        )
        result = await session.execute(query)
        rows = result.all()

    results = [
        FilterItem(
            id=r.id, title=r.title, path=r.path,
            knowledge_type=r.knowledge_type,
            knowledge_level=r.knowledge_level,
            status=r.status,
            created_at=r.created_at.isoformat() if r.created_at else '',
            updated_at=r.updated_at.isoformat(),
            trust_level=r.trust_level,
            access_count=r.access_count,
        )
        for r in rows
    ]

    return FilterResponse(results=results, total=total, aggregation=agg)


# STRIPPED

class ContextRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    max_chars: int = Field(default=4000, ge=500, le=50_000)
    max_sources: int = Field(default=5, ge=1, le=20)
    include_related: bool = Field(default=True)


class ContextSource(BaseModel):
    id: int
    title: str
    path: str
    score: float
    snippet: str
    excerpt: str  # first ~500 chars of content
    knowledge_type: str
    knowledge_level: int


class ContextStats(BaseModel):
    total_sources: int
    total_chars: int
    truncated: bool
    query_chars: int


class ContextResponse(BaseModel):
    query: str
    context: str
    sources: list[ContextSource]
    related: list[ContextSource] = []
    stats: ContextStats


@router.post("/context", response_model=ContextResponse)
async def context_assembly(
    body: ContextRequest,
    request: Request,
    identity: Identity = Depends(get_identity),
):
    """将搜索结果组装为 Agent 可直接消费的上下文。

    输入查询关键词 → 搜索相关文档 → 提取摘要和 chunks → 组装 Markdown 上下文。
    适合作为 LLM Agent 的 RAG 输入源。
    """
    if not identity.has_scope("kb:read"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient scope")

    # STRIPPED
    query_str = body.query.strip()
    has_cjk = any('\\u4e00' <= c <= '\\u9fff' for c in query_str) or \
              any('\\u3000' <= c <= '\\u303f' for c in query_str)

    limit = body.max_sources + 1  # +1 for has_more detection

    async with request.app.state.session_factory() as session:
        if has_cjk:
            like_pattern = f"%{query_str}%"
            search_query = (
                select(
                    Document.id, Document.title, Document.path, Document.content,
                    Document.knowledge_type, Document.knowledge_level,
                    func.substring(Document.content, 1, 500).label("excerpt"),
                )
                .where(
                    Document.status != DocumentStatus.deleted.value,
                    or_(
                        Document.title.ilike(like_pattern),
                        Document.content.ilike(like_pattern),
                    ),
                )
                .order_by(Document.id)
                .limit(limit)
            )
            rank = cast(1.0, Float)
        else:
            tsquery = func.plainto_tsquery("simple", query_str)
            tsvector = func.to_tsvector("simple", Document.title + ' ' + Document.content)
            rank = func.ts_rank(tsvector, tsquery)
            search_query = (
                select(
                    Document.id, Document.title, Document.path, Document.content,
                    Document.knowledge_type, Document.knowledge_level,
                    func.ts_headline(
                        "simple", Document.content, tsquery,
                        "MaxWords=30, MinWords=15"
                    ).label("excerpt"),
                    rank.label("score"),
                )
                .where(
                    Document.status != DocumentStatus.deleted.value,
                    tsvector.op("@@")(tsquery),
                )
                .order_by(rank.desc(), Document.id)
                .limit(limit)
            )

        result = await session.execute(search_query)
        rows = result.all()

    if not rows:
        total = 0
        search_results = []
        related_docs = []
    else:
        total = min(len(rows), body.max_sources)
        search_results = rows[:body.max_sources]
        related_docs = []

        # STRIPPED
        if body.include_related and search_results:
            top = search_results[0]
            parts = (top.path or "").strip("/").split("/")
            parent_dir = "/".join(parts[:-1]) if len(parts) > 1 else parts[0] if parts else ""
            if parent_dir:
                async with request.app.state.session_factory() as session2:
                    rel = await session2.execute(
                        select(
                            Document.id, Document.title, Document.path,
                            Document.content, Document.knowledge_type, Document.knowledge_level,
                        )
                        .where(
                            Document.path.startswith(parent_dir),
                            Document.id != top.id,
                            Document.status != DocumentStatus.deleted.value,
                        )
                        .limit(3)
                    )
                    for rr in rel.all():
                        related_docs.append(ContextSource(
                            id=rr.id, title=rr.title, path=rr.path,
                            score=0.5, snippet="", excerpt=(rr.content or "")[:300],
                            knowledge_type=rr.knowledge_type,
                            knowledge_level=rr.knowledge_level,
                        ))

    # STRIPPED
    context_lines = [f"# 知识库查询: {body.query}", ""]
    sources_list = []

    for i, row in enumerate(search_results):
        # STRIPPED
        content_full = row.content or ""
        excerpt_text = content_full[:500]
        if len(content_full) > 500:
            excerpt_text += "..."
        total_chars_in_doc = len(content_full)
        estimated_chunks = max(1, (total_chars_in_doc + 1999) // 2000)

        # snippet
        snippet = ""
        if has_cjk:
            idx = content_full.lower().find(query_str.lower())
            if idx > -1:
                start = max(0, idx - 60)
                end = min(len(content_full), idx + len(query_str) + 140)
                snippet = ("..." if start > 0 else "") + content_full[start:end] + ("..." if end < len(content_full) else "")
        else:
            snippet = getattr(row, "excerpt", "") or ""

        sources_list.append(ContextSource(
            id=row.id, title=row.title, path=row.path,
            score=float(getattr(row, "score", 1.0)) if not has_cjk else 1.0,
            snippet=snippet or excerpt_text[:200],
            excerpt=excerpt_text,
            knowledge_type=row.knowledge_type,
            knowledge_level=row.knowledge_level,
        ))

        path_display = row.path or ""
        context_lines.append(f"### {i+1}. {row.title}")
        context_lines.append(f"路径：`{path_display}` | 类型：{row.knowledge_type} | 等级：L{row.knowledge_level} | 约 {estimated_chunks} 段")
        context_lines.append("")
        if snippet:
            context_lines.append(snippet)
        elif excerpt_text:
            context_lines.append(excerpt_text)
        context_lines.append("")

    # STRIPPED
    if related_docs:
        context_lines.append("---")
        context_lines.append("**关联推荐：**")
        for rd in related_docs:
            context_lines.append(f"- [{rd.title}]({rd.path})")

    context_str = "\n".join(context_lines)

    # STRIPPED
    truncated = False
    if len(context_str) > body.max_chars:
        truncated_context = context_str[:body.max_chars]
        last_break = max(
            truncated_context.rfind("。"),
            truncated_context.rfind("\n"),
            truncated_context.rfind(". "),
        )
        if last_break > body.max_chars // 2:
            truncated_context = truncated_context[:last_break + 1]
        context_str = truncated_context + "\n\n... [上下文已截断，共 %d 字符，仅显示前 %d 字符]" % (len(context_str), body.max_chars)
        truncated = True

    return ContextResponse(
        query=body.query,
        context=context_str,
        sources=sources_list,
        related=related_docs,
        stats=ContextStats(
            total_sources=len(sources_list),
            total_chars=len(context_str),
            truncated=truncated,
            query_chars=len(body.query),
        ),
    )
