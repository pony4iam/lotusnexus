# Bugs

> 本项目使用 BUGS.md 记录已知问题。提交新 bug 前请先检查是否已存在。
> 状态：🟢 已修复 | 🟡 修复中 | 🔴 待修复

---

## BUG-001 | 2026-06-20
### 状态
🟢 已修复
### 区域
API — 认证兼容
### 描述
`resolve_or_apikey` 在 JWT Cookie 认证时返回 `SessionUser`，不包含 `has_scope`、`agent_id`、`scope` 等 `Identity` 类属性，下游端点调用这些属性时抛 `AttributeError`。
### 影响
lotusnexus 所有 KB API 端点因 identity 属性缺失返回 500
### 根因
新旧版本不兼容：新版 `Identity` 有完整属性集，旧版 `SessionUser` 缺失。`resolve_or_apikey` 根据认证方式返回不同类型，下游未做兼容处理。
### 修复
`lotusnexus/api/kb.py` — `get_identity()` 增加兼容层动态注入缺失属性。此修复为临时方案，需在 lotus-common 层面统一返回类型。
### 验证
✅ lotusnexus `GET /kb/read/60` 正常返回

---

## BUG-002 | 2026-06-20
### 状态
🔴 待修复
### 区域
模型类型不一致
### 描述
`SessionUser.user_id` 为 int 类型，`Identity.user_id` 为 str 类型。数据库审计日志表 `user_id` 字段为 VARCHAR，int 值插入时 PostgreSQL 报类型错误。
### 影响
所有带审计日志的 API 操作在 JWT Cookie 认证模式下返回 500
### 根因
类型设计不统一，两个身份类对同一字段使用不同类型
### 解决方案
统一 `user_id` 类型为 str，或在模型层自动转换
