"""LotusNexus — Seed demo data script"""

from __future__ import annotations

import asyncio
import logging
import os
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger("seed_demo")


@dataclass
class DemoDoc:
    title: str
    content: str
    path: str
    knowledge_type: str = "reference"
    knowledge_level: int = 0


# STRIPPED

DEMO_DOCS = [
    # STRIPPED
    DemoDoc(
        title="LotusNexus 快速上手 (Quick Start Guide)",
        path="通用/新手入门/",
        content="""# LotusNexus 快速上手

> 5 分钟了解 LotusNexus 的基本操作。

## 什么是 LotusNexus？

LotusNexus 是一个知识库管理系统。你可以把它理解为团队的知识中心——在这里存储、搜索、管理和分享知识文档。

## 快速开始

1. **搜索知识**：在首页搜索框输入关键词，系统会从所有文档中检索匹配结果
2. **浏览目录**：左侧目录树按分类组织文档，点击即可阅读
3. **创建文档**：点击"新建"按钮，选择模板或从空白开始编写
4. **管理版本**：每次编辑都会保存历史版本，可以随时对比和回滚

## 写作建议

- 使用 Markdown 格式编写（参见《Markdown 写作规范》）
- 合理使用标题层级（一个 H1 → 多个 H2 → 子标题 H3）
- 代码块标明语言以便语法高亮
- 定期检查已发布文档并及时更新

## 常见问题

**Q: 其他人能看到我的草稿吗？**
A: 草稿（Draft）只有你自己和管理员可见。发布（Published）后对所有有权限的用户可见。

**Q: 如何找回之前的版本？**
A: 在阅读页点击"版本历史"可以查看所有历史版本并回滚。
""",
    ),
    DemoDoc(
        title="Markdown 写作规范 (Markdown Style Guide)",
        path="通用/新手入门/",
        content="""# Markdown 写作规范

> 团队统一 Markdown 写作风格，确保文档一致性和可读性。

## 标题层级

```
# STRIPPED
## 二级标题（主要章节）
### 三级标题（子章节）
#### 四级标题（尽量避免，或用列表替代）
```

- 标题前后各空一行
- 不要跳级（H1 → H3 跳过 H2）

## 文本格式

| 格式 | 语法 | 示例 |
|:-----|:-----|:------|
| 加粗 | `**文本**` | **重要提醒** |
| 斜体 | `*文本*` | *注意* |
| 行内代码 | `` `code` `` | `npm install` |
| 删除线 | `~~文本~~` | ~~已废弃~~ |

## 列表

### 无序列表

```markdown
- 第一项
- 第二项
  - 嵌套项（缩进 2 空格）
```

### 有序列表

```markdown
1. 第一步
2. 第二步
   1. 子步骤（缩进 3 空格）
```

## 代码块

在代码块开头标注语言：

```python
def hello():
    print("Hello, World!")
```

支持的语言标记：`python`、`javascript`、`bash`、`sql`、`yaml`、`json`、`markdown`。

## 表格

表头用 `---` 分隔，列对齐：

| 左对齐 | 居中对齐 | 右对齐 |
|:-------|:--------:|-------:|
| 内容   | 内容     | 内容   |

## 引用

> 这是一段引用文字。多行引用
> 可以在每行前加 `>`。

## 链接和图片

```markdown
[链接文字](https://example.com)
![图片说明](https://example.com/image.png)
```
""",
    ),
    # STRIPPED
    DemoDoc(
        title="项目复盘模板 (Project Retrospective Template)",
        path="通用/项目管理/",
        content="""# 项目复盘模板

> 用于项目结束后进行回顾总结，提炼经验教训。

---

## 基本信息

| 项目 | 内容 |
|:-----|:------|
| 项目名称 | |
| 项目周期 | |
| 参与人员 | |
| 复盘日期 | |

---

## 一、回顾

### 1.1 已完成目标

- [目标 1]
- [目标 2]

### 1.2 未完成目标

- [目标 1]（原因：...）
- [目标 2]（原因：...）

---

## 二、数据分析

| 指标 | 预期 | 实际 | 偏差 |
|:-----|:----:|:----:|:----:|
| 工期 | 天 | 天 | ±天 |
| 工作量 | 人天 | 人天 | ±人天 |
| Bug 数 | 个 | 个 | ±个 |

---

## 三、做得好的（Keep）

1. [具体做法和效果]
2. [具体做法和效果]

---

## 四、做得不好的（Problem）

1. **问题描述**：[具体问题]
   - 根因：[为什么发生]
   - 影响：[什么后果]
   - 改进：[怎么避免]

---

## 五、行动项

| # | 改进措施 | 负责人 | 截止日期 |
|:-:|:---------|:------|:--------:|
| 1 | | | |
| 2 | | | |
""",
    ),
    DemoDoc(
        title="故障报告模板 (Incident Report Template)",
        path="通用/项目管理/",
        content="""# 故障报告模板

> 记录故障事件，用于事后分析和改进。

---

## 基本信息

| 字段 | 内容 |
|:-----|:------|
| 故障编号 | IR- |
| 报告人 | |
| 发现时间 | |
| 恢复时间 | |
| 持续时间 | |
| 影响范围 | |
| 严重程度 | 🔴 严重 / 🟡 中等 / 🟢 轻微 |

---

## 故障描述

[清晰描述故障现象]

---

## 时间线

| 时间 | 事件 |
|:----|:-----|
| T0 | 发现故障 |
| T1 | 开始排查 |
| T2 | 定位根因 |
| T3 | 实施修复 |
| T4 | 验证恢复 |

---

## 根因分析

[使用 5-Why 或其他方法分析根本原因]

1. 为什么？→
2. 为什么？→
3. 为什么？→
4. 为什么？→
5. 为什么？→

---

## 修复措施

| 措施 | 责任人 | 状态 |
|:-----|:-------|:----:|
| 临时止损 | | ✅ |
| 根本修复 | | ⏳ |
| 监控补充 | | ⏳ |

---

## 经验教训

1. [可以改进的流程]
2. [可以预警的指标]
3. [可以自动化的工作]
""",
    ),
    # STRIPPED
    DemoDoc(
        title="API 设计规范 (API Design Guide)",
        path="通用/技术实践/",
        content="""# API 设计规范

> RESTful API 设计原则和命名规范。

## URL 规范

### 资源命名

使用名词复数形式：

| ✅ 推荐 | ❌ 不推荐 |
|:--------|:---------|
| `/api/users` | `/api/getUsers` |
| `/api/orders` | `/api/listOrders` |
| `/api/documents/{id}` | `/api/document/{id}` |

### 路径层级

```
GET    /api/users
POST   /api/users
GET    /api/users/{id}
PATCH  /api/users/{id}
DELETE /api/users/{id}
GET    /api/users/{id}/orders
```

### 版本控制

在 URL 前缀中标注版本：

```
/api/v1/users
/api/v2/users
```

## 请求规范

### 分页

```
GET /api/users?offset=0&limit=20
```

响应包含：

```json
{
  "items": [],
  "total": 100,
  "offset": 0,
  "limit": 20
}
```

### 过滤和排序

```
GET /api/users?role=admin&status=active&sort=-created_at
```

- 查询参数命名使用 `snake_case`
- `-field` 表示降序，`field` 表示升序

## 响应规范

### 成功响应

```json
{
  "id": 1,
  "name": "张三",
  "created_at": "2026-01-01T00:00:00Z"
}
```

### 错误响应

```json
{
  "detail": "资源不存在",
  "code": "not_found",
  "status": 404
}
```

| HTTP 状态码 | 含义 |
|:-----------|:-----|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未认证 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |
""",
    ),
    DemoDoc(
        title="代码审查清单 (Code Review Checklist)",
        path="通用/技术实践/",
        content="""# 代码审查清单

> 代码审查前对照检查，确保审查质量。

---

## 功能正确性

- [ ] 代码实现了预期功能吗？
- [ ] 是否覆盖了边界情况？
- [ ] 错误情况是否被正确处理？
- [ ] 并发场景是否存在竞态条件？

## 安全性

- [ ] 用户输入是否被正确校验和转义？
- [ ] SQL 查询是否使用参数化查询？
- [ ] API 端点是否有权限检查？
- [ ] 敏感信息是否被记录到日志？

## 性能

- [ ] 是否存在 N+1 查询问题？
- [ ] 数据库查询是否使用了合适的索引？
- [ ] 是否有不必要的循环或重复计算？
- [ ] 大数据量场景是否考虑了分页？

## 可维护性

- [ ] 代码是否有清晰的命名？
- [ ] 函数/方法是否职责单一？
- [ ] 是否存在重复代码需要抽取？
- [ ] 是否包含必要的注释？
- [ ] 是否编写了测试？

## 代码风格

- [ ] 是否符合项目的代码风格规范？
- [ ] 是否使用了统一的分隔符和缩进？
- [ ] 未使用的导入和变量是否已清理？
- [ ] 日志级别是否合理？

## 兼容性

- [ ] API 变更是否向后兼容？
- [ ] 数据库迁移是否可回滚？
- [ ] 配置改动是否考虑了存量环境？
""",
    ),
    # STRIPPED
    DemoDoc(
        title="知识库目录结构建议 (KB Directory Structure Guide)",
        path="通用/团队协作/",
        content="""# 知识库目录结构建议

> 合理组织知识库目录，让知识更容易被发现和管理。

## 顶层分类

推荐按以下维度组织顶层目录：

```
团队/
├── 项目/
├── 技术/
├── 流程/
├── 运营/
└── 团队/
```

## 命名规范

- 目录名使用 `大写驼峰` 或 `kebab-case`
- 避免过深的嵌套（建议不超过 3 层）
- 使用数字前缀排序（如 `01-入门指南`）

## 知识类型

每篇文档可以标注类型：

| 类型 | 说明 | 示例 |
|:-----|:------|:------|
| `howto` | 操作指南 | "如何部署服务" |
| `reference` | 参考文档 | "配置参数说明" |
| `troubleshoot` | 故障排查 | "启动失败怎么办" |
| `config_template` | 配置模板 | "Nginx 配置示例" |
| `integration_case` | 集成案例 | "对接 SSO 实践" |

## 知识等级

| 等级 | 可见范围 | 示例 |
|:-----|:---------|:------|
| L0 | 全员可见 | 团队 Wiki、使用指南 |
| L1 | 团队成员 | 项目文档、会议纪要 |
| L2 | 核心成员 | 详细方案设计 |
| L3 | 特定角色 | 架构决策记录 |
| L4 | 仅管理员 | 安全审计、人员信息 |

## 定期维护

- 每月检查过期文档，标记或归档
- 每个项目结束后，沉淀经验到知识库
- 新成员入职时，检查入门文档是否需要更新
""",
    ),
    DemoDoc(
        title="远程会议纪要模板 (Meeting Notes Template)",
        path="通用/团队协作/",
        content="""# 远程会议纪要模板

> 统一会议纪要格式，确保信息完整可追溯。

---

## 基本信息

| 项目 | 内容 |
|:-----|:------|
| 会议主题 | |
| 日期时间 | |
| 参会人员 | |
| 主持人 | |
| 记录人 | |

---

## 议题

### 议题 1：[标题]

**讨论要点：**

- [讨论内容]
- [讨论内容]

**结论：**

[达成一致的结论]

**待办：**

- [ ] [事项] — 负责人 — 截止日期

### 议题 2：[标题]

**讨论要点：**

- [讨论内容]

**结论：**

[达成一致的结论]

**待办：**

- [ ] [事项] — 负责人 — 截止日期

---

## 遗留问题

| # | 问题 | 下一步 | 负责人 |
|:-:|:-----|:------|:-------|
| 1 | | | |
| 2 | | | |

---

## 下次会议

- **时间**：
- **议题预备**：
""",
    ),
]


# STRIPPED

INSERT_SQL = """
INSERT INTO documents (title, content, path, status, knowledge_type, knowledge_level, trust_level, created_by, updated_by, current_version, extra, created_at, updated_at)
VALUES ($1, $2, $3, 'published', $4, $5, 0, 'seed-demo', 'seed-demo', 1, '{}'::json, NOW(), NOW())
RETURNING id
"""

CHECK_SQL = "SELECT COUNT(*) FROM documents WHERE path LIKE '通用/%'"


async def seed_demo(database_url: str | None = None) -> bool:
    """STRIPPED"""
    import asyncpg

    url = database_url or os.environ.get("DATABASE_URL")
    if not url:
        logger.error("DATABASE_URL 未设置")
        return False

    # STRIPPED
    url = url.replace("postgresql+asyncpg://", "postgresql://")
    conn = await asyncpg.connect(url)

    try:
        # STRIPPED
        count = await conn.fetchval(CHECK_SQL)
        if count and count > 0:
            logger.info("示例数据已存在 (%d 篇)，跳过导入", count)
            return False

        # STRIPPED
        inserted = 0
        for doc in DEMO_DOCS:
            doc_id = await conn.fetchval(
                INSERT_SQL,
                doc.title,
                doc.content,
                doc.path.rstrip("/"),
                doc.knowledge_type,
                doc.knowledge_level,
            )
            inserted += 1
            logger.info("  ✅ %s (id=%s)", doc.title[:30], doc_id)

        logger.info("示例数据导入完成：%d 篇", inserted)
        return True

    finally:
        await conn.close()


async def main():
    ok = await seed_demo()
    if not ok:
        exit(1)


if __name__ == "__main__":
    asyncio.run(main())
