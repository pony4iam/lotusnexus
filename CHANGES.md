# Changelog

## [v0.2.10] — 2026-06-28 — Muse Integration Prep + i18n P0

### Added
- **access_count tracking**: Document model adds `access_count` field, auto-increment on read
- **filter field completion**: Search response returns `created_at`, `trust_level`, `access_count`
- **Event Bus integration**: `document.created` / `document.status_changed` events on write/update/delete/draft review
- **i18n bilingual support**: Portal fully supports Chinese/English toggle (react-i18next, 14 namespaces × 2 languages, 460+ keys)

### Fixed
- **Test env rebuild**: pgvector Docker image fix, `audit_logs.channel` compat
- **Production DB schema**: `ALTER TABLE documents ADD COLUMN access_count` + `audit_logs.channel`
- **Production uvicorn**: Correct `DATABASE_URL` env var (default 5432 → Docker PG 5433)
- **API Key bcrypt compat**: Prefix-based key verification using `raw_key[:10]`

### Infrastructure
- Soul full regression 36/36 ✅
- Production deployment verification 5/5 ✅
- nginx `/lotusnexus/api/` → `/api/v1/` proxy path compatibility

## [v0.2.9] — 2026-06-26 — Draft Scope + Date Fix

### Added
- **kb:draft scope**: New write-draft permission scope
- API route: `kb:draft` forces draft mode even with `as_draft=false`

### Fixed
- **API Key page date**: Portal expiry column shows correct full date (YYYY-MM-DD)

## [v0.2.8] — 2026-06-26 — Search Quality

### Changed
- **RRF k 60→30**: Exact match gets higher fusion weight
- **Short query FTS boost 1.5×**: ≤3 char queries favor keyword matching
- **Exact title match scoring**: Full title hit +0.5, partial +0.25

## [v0.2.7] — 2026-06-26 — Quota API + Security

### Added
- **Quota query API**: `GET /me/quota` returns remaining requests, Portal quota bar

### Fixed
- **MCP kb_search 405**: tools.py search switched GET→POST
- **PG port security**: docker-compose binds `127.0.0.1:5433`
- **OpenFGA port security**: `8083/8084/3001` localhost bind
- **API Key governance**: Moved to `~/.hermes/.env` (600 permissions)

## [v0.2.6] — 2026-06-25 — MCP Write + Draft Flow

### Added
- **MCP kb_write/kb_update/kb_delete**: MCP tools for KB write operations
- **Draft creation flow**: Submit → admin review → publish/reject
- **Draft API `POST /kb/{id}/publish`**: Publish or reject drafts

### Fixed
- **MCP kb_search empty path**: Defaults to root path `/`
- **Seed data integration**: Type mapping, i18n stubs, OSS README sync

## [v0.2.5] — 2026-06-24 — Share API + OpenFGA

### Added
- **Share API**: `POST /share` create, `GET /share/{token}` read, `DELETE /share/{token}` revoke
- **OpenFGA permission model**: 4-level hierarchy (product_line → capability → directory → document)
- **OpenFGA integration**: check/tuple CRUD endpoints in permissions API
- **Batch API Key creation**: `POST /keys/batch` for multi-key generation

## [v0.2.4] — 2026-06-24 — Audit Log + User Fix

### Added
- **channel field**: `audit_logs` adds `channel` column (portal/mcp/api_key/share)
- **user_id unification**: Portal login uses login_name instead of PG primary key
- **Share audit**: `create_share_link` / `get_shared_doc` / `revoke_share_link` audit logging

### Fixed
- **User group assignment**: Corrected group for internal user
- **Viewer rights**: JWT Cookie auth now checks `is_admin()` correctly

## [v0.2.3] — 2026-06-22 — QoL + Security

### Added
- **Scroll pagination**: BrowsePage `Load More` with offset-based pagination
- **Tree API pagination**: `limit` + `offset` params, `has_more` response field
- **Rate limiting**: Sliding window per API Key (configurable: max_requests/min_interval)

### Security
- **Auth middleware**: Cookie + Bearer token unified in `get_identity()`
- **Key 403 → 401**: Permission errors now return proper 401 status

## [v0.2.1-v0.2.2] — 2026-06-21 — Portal + Seed

### Added
- Portal: Knowledge, Heatmap, GapMap, Draft, Search pages
- Seed: Batch doc ingestion, i18n stubs
- Docker Compose: One-command deployment

## [v0.1.x] — Foundation

- KB CRUD, FTS search, path-tree navigation
- API Key auth, audit logging, draft system
- Event bus, rate limiting, OpenFGA integration
