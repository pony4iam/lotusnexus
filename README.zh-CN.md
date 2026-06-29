# LotusNexus

> **Agent 知识数据面** — 下一代 AI 知识库。存储、搜索、治理和审计由 AI Agent 生产和消费的知识。

LotusNexus 是一个为 AI 时代设计的开源知识库。它为人（Portal）和 AI Agent（MCP/HTTP API）提供统一的知识存储、搜索和管理能力——所有操作在统一的权限、审计和审核框架下进行。

---

## 架构

```
Consumers (Portal / MCP / 3rd-Party Tools / Any Agent)
    │
    ▼
Nexus API Layer (HTTP REST / MCP / Auth / Rate Limit)
    │
    ▼
Knowledge Service Layer (CRUD / Search / Validate / Event Bus / Permission / Audit)
    │
    ▼
PostgreSQL + OpenFGA + Memory Layer (pgvector + JSONB)
```

| 层级 | 职责 |
|:-----|:------|
| **消费者** | Web Portal（人类用户）、MCP 客户端（Agent）、3rd-Party 工具 |
| **API 层** | REST 端点、MCP SSE 传输、认证、限流、CORS |
| **服务层** | 文档 CRUD、向量/文本搜索、校验、事件总线、权限执行、审计日志 |
| **数据层** | PostgreSQL（pgvector 向量嵌入 + JSONB 元数据）、OpenFGA 细粒度授权 |

---

## 功能

| 类别 | 功能 | 说明 | 版本 |
|:-----|:-----|:------|:----:|
| 🔍 **搜索** | 全文搜索 | PostgreSQL FTS，支持中日韩文，片段高亮 | **免费** |
| | 语义搜索 | pgvector 向量搜索，RRF 融合排序 | **免费** |
| | 知识树 | 按分类目录浏览知识 | **免费** |
| | 搜索分析 | 未命中查询聚合、使用统计 | **企业版** |
| 📝 **知识** | 知识 CRUD | 创建、读取、更新、删除、版本管理 | **免费** |
| | 草稿工作流 | 草稿 → 审核 → 发布管线 | **免费** |
| | 版本管理 | 文档历史、差异对比、回滚 | **免费** |
| | 知识质量 | 质量评分、缺口分析、热力图 | **企业版** |
| | 搜索日志 | 搜索历史与查询跟踪 | **企业版** |
| | 用户反馈 | 文档有用性评分 | **企业版** |
| 🤖 **Agent** | MCP 原生支持 | 基于 SSE 的 Model Context Protocol 服务 | **免费** |
| | 事件总线 & Webhook | 知识生命周期事件的发布/订阅 | **免费** |
| 🔐 **安全** | JWT 认证 | 用户登录与会话管理 | **免费** |
| | OpenFGA ReBAC | 细粒度基于关系的访问控制 | **免费** |
| | 安全响应头 | CSP、HSTS、X-Frame-Options 加固 | **免费** |
| | API Key 管理 | 带作用域的 Service-to-Service API Key | **免费** |
| | 限流 | 按用户和 IP 的请求限流 | **企业版** |
| | 验证码 | 滑块验证码防暴力破解 | **免费** |
| | 安全策略控制台 | 密码策略、账户锁定、会话配置 | **企业版** |
| 📊 **管理** | 审计追溯 | 知识操作历史查询 | **免费** |
| | 审计导出 | CSV/PDF/JSON 审计日志导出 | **企业版** |
| | 平台配置 | 系统配置管理界面 | **企业版** |
| | 管理员用户管理 | 用户列表、激活、角色管理 | **企业版** |
| 🌐 **协作** | 分享链接 | 限时、密码保护的分享链接 | **企业版** |

> **企业版** 功能需要商业许可。设置 `FEATURE_ENTERPRISE=true` 环境变量即可解锁。

---

## 快速开始

### 前提条件

- Python 3.11+
- PostgreSQL 16+（需要 pgvector 扩展）
- OpenFGA（可选，权限功能需要）

### 安装运行

```bash
# 从 PyPI 安装
pip install lotusnexus

# 启动服务（需要运行中的 PostgreSQL 实例）
lotusnexus start
```

或用 Docker 运行：

```bash
docker run -d \
  -p 8000:8000 \
  -e DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/lotusnexus \
  ghcr.io/nousresearch/lotusnexus:latest
```

### 开发环境搭建

```bash
# Clone 仓库并以可编辑模式安装
git clone https://github.com/pony4iam/lotusnexus.git
cd lotusnexus
pip install -e ".[dev]"

# 配置环境变量
export DATABASE_URL="postgresql+asyncpg://your_user:your_pass@localhost:5432/lotusnexus"

# 启动开发服务
uvicorn lotusnexus.app:create_app --factory --reload
```

API 访问地址：`http://localhost:8000/api/v1/`，MCP SSE 端点：`http://localhost:8000/mcp/sse`。

---

## API 概览

| 端点 | 说明 |
|:-----|:------|
| `GET /api/v1/health` | 健康检查与就绪探测 |
| `POST /api/v1/auth/login` | 用户认证（JWT） |
| `POST /api/v1/auth/register` | 用户注册 |
| `GET/POST/PUT/DELETE /api/v1/kb/*` | 知识文档 CRUD |
| `GET /api/v1/kb/search` | 全文 + 语义搜索 |
| `GET /api/v1/kb/tree` | 知识分类目录树 |
| `GET /api/v1/audit/*` | 审计日志查询 |
| `GET/POST/PUT /api/v1/permissions/*` | 权限管理 |
| `GET /api/v1/keys/*` | API Key 管理 |
| `SSE /mcp/sse` | MCP Server-Sent Events 端点 |

---

## MCP（Model Context Protocol）

LotusNexus 内置了一等公民的 MCP 服务，AI 代理可以通过 MCP 工具直接操作知识库：

- **`kb_search`** — 搜索知识文档
- **`kb_read`** — 读取文档全文
- **`kb_write`** — 创建知识文档
- **`kb_update`** — 更新已有文档
- **`kb_delete`** — 删除文档
- **`kb_tree`** — 获取知识目录树
- **`kb_context`** — 获取相关上下文

Agent 通过 MCP SSE 端点连接；Portal 用户通过 REST API 访问同一份数据——一致性有保障。

---

## 配置

关键环境变量：

| 变量 | 默认值 | 说明 |
|:-----|:------|:------|
| `DATABASE_URL` | `postgresql+asyncpg://user:pass@localhost:5432/lotusnexus` | PostgreSQL 连接字符串 |
| `SECRET_KEY` | — | JWT 签名密钥（生产环境**必须**设置） |
| `OPENFGA_HOST` | `127.0.0.1` | OpenFGA 服务地址 |
| `OPENFGA_PORT` | `8083` | OpenFGA 服务端口 |
| `MCP_ENABLED` | `true` | 启用 MCP SSE 端点 |
| `LOG_LEVEL` | `INFO` | 日志级别 |

---

## 贡献

欢迎贡献！请阅读：

- [CONTRIBUTING.md](CONTRIBUTING.md) — 详细贡献指南
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — 社区行为准则
- [Issues](https://github.com/pony4iam/lotusnexus/issues) — 报告 Bug 与功能请求

### 快速贡献流程

1. Fork 仓库并 clone 你的 fork
2. 创建功能分支：`git checkout -b feat/my-feature`
3. 修改并运行测试：`pytest -v`
4. 检查代码风格：`ruff check . && ruff format --check .`
5. 提交 PR

---

## 许可证

版权所有 © 2026 LotusNexus Contributors

基于 [Apache License, Version 2.0](LICENSE) 许可。你可以在以下地址获取许可证副本：

```
http://www.apache.org/licenses/LICENSE-2.0
```

除非适用法律要求或书面同意，本软件按"现状"分发，不提供任何明示或暗示的担保。
