# Roadmap

> LotusNexus is an open-source knowledge base designed for the AI era. Below is what we've shipped and what's coming.

---

## ✅ Shipped

### v0.2.10 — Muse Integration Prep + i18n

| Feature | Description |
|:--------|:------------|
| **i18n (English/Chinese)** | Full portal bilingual support (react-i18next, 14 namespaces × 2 languages) |
| **Event Bus** | Publish events on document write/update/delete/draft review |
| **access_count tracking** | Read count auto-increment on document access |
| **Enhanced search response** | `created_at`, `trust_level`, `access_count` in search results |

### v0.2.4-v0.2.9 — Search, Quota, Scope, Security

| Feature | Description |
|:--------|:------------|
| **Search quality** | RRF k=60, short query FTS boost, exact title match scoring |
| **API quota** | Query remaining quota, portal quota bar display |
| **Draft scope** | `kb:draft` permission scope for write-draft-only keys |
| **MCP integration** | Model Context Protocol server for AI agent access |
| **Security hardening** | PG port localhost binding, OpenFGA localhost only, API Key bcrypt |

### v0.1.x — Foundation

| Feature | Description |
|:--------|:------------|
| **KB CRUD** | Create, read, update, delete knowledge documents |
| **Full-text search** | PostgreSQL FTS with snippets and highlighting |
| **Path-tree navigation** | Browse documents by path hierarchy |
| **API Key auth** | Bearer token authentication with scope-based access control |
| **Audit logging** | Append-only audit trail for all operations |
| **Docker Compose** | One-command deployment |

### Deployment

- **Docker Compose**: `docker compose up -d` (PostgreSQL + pgvector + LotusNexus API + Portal)
- **Config**: `init-pg.sql` auto-creates extensions and schema
- **Auth**: API Key (Bearer token) + JWT session (Cookie)

---

## 🔄 In Progress

- [ ] **Muse Gap Detection**: Automated knowledge gap identification and draft creation
- [ ] **pgvector semantic search**: Vector embedding + FTS hybrid search
- [ ] **Permission model refinement**: OpenFGA ReBAC for fine-grained access control

---

## 🗺️ Planned

- [ ] **Knowledge quality metrics**: Trust scoring, coverage analysis, stale detection
- [ ] **Webhook/subscription**: Event-driven knowledge sync
- [ ] **Feedback system**: User ratings and improvement suggestions
- [ ] **Scheduled scans**: Periodic knowledge base health checks
- [ ] **API SDKs**: Client libraries for popular languages

---

## Want to contribute?

Check out [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, coding guidelines, and PR process. Good first issues are tagged [`good first issue`](https://github.com/pony4iam/lotusnexus/issues).
