# Bugs

> This file tracks known issues. Check before filing a new bug.

## BUG-001 | Seed Data Migration
### Status
⬜ Pending
### Area
Seed data migration
### Description
SSO knowledge path structure needs alignment with OpenFGA four-level permission model.
### Impact
Phase 0 seed data migration
### Root Cause
N/A — Known migration task
### Solution
Create path-permission mapping table, validate during migration

## BUG-002 | API Auth Compatibility
### Status
🟢 Fixed
### Area
API — Auth compatibility
### Description
Version mismatch in lotus-common: `resolve_or_apikey` returns `SessionUser` (missing `has_scope`, `agent_id`, `scope`, `key_type`, `trust_level`, `api_key_id` attributes). All `Identity` property access throws `AttributeError`.
### Impact
All Portal KB operations return 500
### Root Cause
Version mismatch in lotus-common. Old version returns `SessionUser` (JWT Cookie auth) instead of `Identity`.
### Fix
`get_identity()` in `kb.py` adds compatibility layer with dynamic Identity property injection
### Verification
✅ `GET /kb/read` returns document content (not 500)

## BUG-003 | Tree API Missing Doc IDs
### Status
🟢 Fixed
### Area
API — Directory tree
### Description
`GET /kb/tree` only returns directory structure with document counts, no document IDs or titles. Portal BrowsePage cannot display or navigate to documents.
### Impact
Browse page shows expandable directories but no clickable documents
### Root Cause
`get_tree` uses `GROUP BY path` aggregation query, counts only
### Fix
Add second query `SELECT id, title, path FROM documents`, populate `_docs: [{id, title}]` in leaf nodes
### Verification
✅ `GET /kb/tree` returns `_docs` arrays in leaf nodes

## BUG-004 | BrowsePage Logic Error
### Status
🟢 Fixed
### Area
Portal — BrowsePage
### Description
Empty object `{}` is truthy in JavaScript, causing `children` to be set to empty array `[]`. `toggleExpand` checks `!node.children` for leaf detection — empty array is truthy, so document list never renders.
### Impact
Clicking tree leaf shows empty panel instead of document list
### Root Cause
`children` assignment uses `val._children ? buildList(...) : undefined`, but `{}` is truthy
### Fix
Reuse existing `hasChildren` variable: `children: hasChildren ? buildList(…) : undefined`
### Verification
✅ Portal BrowsePage shows document list on leaf click

## BUG-005 | Audit Log Type Mismatch
### Status
🟢 Fixed
### Area
API — Audit log
### Description
`audit.log()` uses `identity.agent_id` — `SessionUser` has no such attribute (returns None). Worse: `SessionUser.user_id` is int (e.g. 1) but `audit_logs.user_id` is VARCHAR, causing PostgreSQL type error.
### Impact
All audit-logged API endpoints return 500
### Root Cause
`Identity.user_id` is str, `SessionUser.user_id` is int
### Fix
BUG-002 fix includes `user_id` type cast: `if isinstance(user.user_id, int): user.user_id = str(user.user_id)`
### Verification
