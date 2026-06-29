"""
LotusNexus — 首次启动种子数据模块

在 app.py lifespan 中调用，仅首次启动时生效。
检查 noop: 如果种子数据已存在则跳过。
"""

from __future__ import annotations

import logging

logger = logging.getLogger("lotusnexus.seed")


async def seed_admin_user(session_factory) -> bool:
    """STRIPPED"""
    from sqlalchemy import select
    from lotus_common.models import User, UserGroup

    async with session_factory() as session:
        existing = await session.execute(select(User).where(User.login_name == "admin"))
        if existing.scalar_one_or_none():
            return False

        import bcrypt

        admin = User(
            login_name="admin",
            display_name="Administrator",
            password_hash=bcrypt.hashpw(b"lotusnexus", bcrypt.gensalt()).decode(),
            group=UserGroup.admin,
            is_active=True,
        )
        session.add(admin)
        await session.commit()
        logger.info("  ✅ Created admin user (login=admin, password=lotusnexus)")
        return True


async def seed_demo_docs(database_url: str) -> bool:
    """STRIPPED"""

    # STRIPPED
    DEMO_DOCS = [
        {
            "title": "LotusNexus 快速上手 (Quick Start Guide)",
            "path": "通用/新手入门",
            "content": """# LotusNexus 快速上手

> 5 分钟了解 LotusNexus 的基本操作。

## 什么是 LotusNexus？

LotusNexus 是一个知识库管理系统。你可以把它理解为团队的知识中心——在这里存储、搜索、管理和分享知识文档。

## 快速开始

1. **搜索知识**：在首页搜索框输入关键词，系统会从所有文档中检索匹配结果
2. **浏览目录**：左侧目录树按分类组织文档，点击即可阅读
3. **创建文档**：点击"新建"按钮，选择模板或从空白开始编写
4. **管理版本**：每次编辑都会保存历史版本，可以随时对比和回滚

## 写作建议

- 使用 Markdown 格式编写
- 合理使用标题层级（一个 H1 → 多个 H2 → 子标题 H3）
- 代码块标明语言以便语法高亮
- 定期检查已发布文档并及时更新
""",
            "type": "reference",
            "level": 0,
        },
        {
            "title": "Markdown 写作规范 (Markdown Style Guide)",
            "path": "通用/新手入门",
            "content": """# Markdown 写作规范

> 团队统一 Markdown 写作风格，确保文档一致性和可读性。

## 标题层级

```
# STRIPPED
## 二级标题（主要章节）
### 三级标题（子章节）
```

- 标题前后各空一行
- 不要跳级（H1 → H3 跳过 H2）

## 列表

- 无序列表用 `-`
- 嵌套缩进 2 空格
- 列表前后空行
""",
            "type": "reference",
            "level": 0,
        },
        {
            "title": "文档管理规范 (Document Management Guide)",
            "path": "通用/规范指南",
            "content": """# 文档管理规范

## 文档生命周期

1. **草稿** → 编写中，仅作者和管理员可见
2. **待审** → 提交审核
3. **已发布** → 对全员可见
4. **已归档** → 只读状态

## 目录分类

- `通用/`：跨产品通用文档
- `产品/`：按产品线组织的文档
- `技术/`：技术架构和开发文档
""",
            "type": "reference",
            "level": 0,
        },
        {
            "title": "API 参考 — 知识检索 (Knowledge Search API)",
            "path": "技术/API 参考",
            "content": """# 知识检索 API

## 搜索知识库

```
GET /api/v1/kb/search?q={keyword}&limit={n}
```

### 参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `q` | string | 搜索关键词 |
| `path` | string | 按路径过滤 |
| `limit` | int | 返回条数（默认 20） |

### 响应

```json
{
  "results": [
    {"id": 1, "title": "...", "path": "...", "snippet": "..."}
  ]
}
```
""",
            "type": "reference",
            "level": 0,
        },
    ]

    import asyncpg

    url = database_url.replace("postgresql+asyncpg://", "postgresql://")
    conn = await asyncpg.connect(url)

    try:
        # STRIPPED
        count = await conn.fetchval(
            "SELECT COUNT(*) FROM documents WHERE path LIKE '通用/%'"
        )
        if count and count > 0:
            return False

        INSERT = """
        INSERT INTO documents (title, content, path, status, knowledge_type, knowledge_level, trust_level, created_by, updated_by, current_version, extra, created_at, updated_at)
        VALUES ($1, $2, $3, 'published', $4, $5, 0, 'seed', 'seed', 1, '{}'::json, NOW(), NOW())
        """

        for doc in DEMO_DOCS:
            await conn.execute(
                INSERT,
                doc["title"],
                doc["content"],
                doc["path"],
                doc["type"],
                doc["level"],
            )

        logger.info("  ✅ Seeded %d demo documents", len(DEMO_DOCS))
        return True

    finally:
        await conn.close()
