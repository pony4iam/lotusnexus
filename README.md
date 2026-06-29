# LotusNexus

> **The Knowledge Data Plane for AI Agents** — store, search, govern, and audit knowledge produced and consumed by AI agents.

LotusNexus provides a unified backend for both **human operators** (via a web Portal) and **AI agents** (via MCP/HTTP APIs) to read, write, search, and manage knowledge — all under a single permission, audit, and review framework.

| [Quick Start](#quick-start) | [API](#api-overview) | [MCP](#mcp-model-context-protocol) | [Configuration](#configuration) | [中文版](README.zh-CN.md) |

---

## Architecture

```
Consumers (Portal / MCP / Any Agent)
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

| Layer | Responsibility |
|-------|---------------|
| **Consumers** | Web Portal (human), MCP clients (agents), external tools |
| **API Layer** | REST endpoints, MCP SSE transport, authentication, rate limiting, CORS |
| **Service Layer** | Document CRUD, vector/text search, validation, event bus, permission enforcement, audit logging |
| **Data Layer** | PostgreSQL (pgvector for embeddings, JSONB for metadata), OpenFGA for fine-grained authorization |

---

## Features

| Category | Feature | Description |
|:---------|:--------|:------------|
| 🔍 **Search** | Full-Text Search | PostgreSQL FTS with CJK support, snippet highlighting |
| | Semantic Search | pgvector-powered vector search with RRF fusion |
| | Knowledge Tree | Browse knowledge by category directory |
| 📝 **Knowledge** | Knowledge CRUD | Create, read, update, delete, version documents |
| | Draft Workflow | Draft → review → publish pipeline |
| | Version Management | Document history, diffs, rollback |
| 🤖 **Agent** | MCP Native Support | SSE-based Model Context Protocol server |
| | Webhook Events | Knowledge lifecycle event notification |
| 🔐 **Security** | JWT Authentication | User login and session management |
| | API Key Management | Scoped service-to-service API keys |
| | Captcha Protection | Slider captcha against brute-force login |
| | Security Headers | CSP, HSTS, X-Frame-Options hardening |
| | OpenFGA ReBAC | Fine-grained relationship-based access control |
| | Security Policy Console | Password policy, account lockout, session config |
| 📊 **Management** | Audit Trail | View knowledge operation history |
| | User Management | User list, activation, role management |
| | Platform Config | System configuration management UI |
| 🌐 **Integration** | Share Links | Time-limited, password-protected sharing |

---

## Quick Start

### Option A: Docker Compose (recommended)

```bash
# Clone the repo
git clone https://github.com/pony4iam/lotusnexus.git
cd lotusnexus

# Start everything — PostgreSQL, OpenFGA, and the app
docker compose up

# The API is now available at http://localhost:8000
# Default admin login: admin / lotusnexus
```

### Option B: Manual Setup

**Prerequisites:**
- Python 3.11+
- PostgreSQL 16+ (with pgvector extension)
- OpenFGA (optional, required for permission features)

```bash
# Install
git clone https://github.com/pony4iam/lotusnexus.git
cd lotusnexus
pip install -e ".[dev]"

# Configure
export DATABASE_URL="postgresql+asyncpg://user:pass@localhost:5432/lotusnexus"

# Run
uvicorn lotusnexus.app:create_app --factory --reload
```

The API will be available at `http://localhost:8000/api/v1/` and the MCP SSE endpoint at `http://localhost:8000/mcp/sse`.

---

## API Overview

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/health` | Health check & readiness probe |
| `POST /api/v1/auth/login` | User authentication (JWT) |
| `POST /api/v1/auth/logout` | Session logout |
| `GET /api/v1/auth/me` | Current user info |
| `GET/POST /api/v1/auth/captcha/*` | Slider captcha challenge & verify |
| `GET/POST/PUT/DELETE /api/v1/keys/*` | API key management |
| `GET/POST/PUT /api/v1/admin/users` | User management (admin) |
| `GET/POST/PUT /api/v1/kb/*` | Knowledge document CRUD |
| `GET /api/v1/kb/search` | Full-text + vector search |
| `GET /api/v1/kb/tree` | Knowledge category tree |
| `GET/POST/PUT /api/v1/permissions/*` | Permission management |
| `GET/PUT /api/v1/admin/security/*` | Security policy configuration |
| `GET/POST/PUT/DELETE /api/v1/share/*` | Share link management |
| `GET/POST/PUT/DELETE /api/v1/events/*` | Webhook management |
| `GET /api/v1/audit/*` | Audit log queries |
| `GET/PUT /api/v1/config/*` | Platform configuration |
| `GET/POST /api/v1/feedback/*` | User feedback & ratings |
| `SSE /mcp/sse` | MCP Server-Sent Events endpoint |

---

## MCP (Model Context Protocol)

LotusNexus ships with a first-class MCP server, enabling AI agents to interact with the knowledge base directly:

- **`kb_search`** — Search knowledge documents by query
- **`kb_read`** — Read a document's full content
- **`kb_write`** — Create a new knowledge document
- **`kb_update`** — Update an existing document
- **`kb_delete`** — Delete a document
- **`kb_tree`** — Get the knowledge directory tree
- **`kb_context`** — Get relevant context for a given query

Agents connect via the MCP SSE endpoint; human Portal users access the same data via the REST API.

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql+asyncpg://lotus:lotus@localhost:5432/lotusnexus` | PostgreSQL connection string |
| `SECRET_KEY` | `oss-dev-secret-change-me` | JWT signing secret (REQUIRED in production) |
| `OPENFGA_HOST` | `127.0.0.1` | OpenFGA server host |
| `OPENFGA_PORT` | `8083` | OpenFGA server port |
| `MCP_ENABLED` | `true` | Enable MCP SSE endpoint |
| `LOG_LEVEL` | `INFO` | Logging level (DEBUG, INFO, WARNING, ERROR) |

---

## Contributing

We welcome contributions! Please see:

- [CONTRIBUTING.md](CONTRIBUTING.md) — detailed contribution guide
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards
- [Issues](https://github.com/pony4iam/lotusnexus/issues) — bug reports & feature requests

### Quick Contribution Flow

1. Fork the repo & clone your fork
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make changes & run tests: `pytest -v`
4. Submit a PR

---

## License

Copyright © 2026 LotusNexus Contributors

Licensed under the [Apache License, Version 2.0](LICENSE).

```
http://www.apache.org/licenses/LICENSE-2.0
```

Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
