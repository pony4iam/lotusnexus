# Backlog

## Phase 0

### 数据库模型
- [ ] Document 表（ID + title + content + status + metadata + versioning + trust_level + source_ref）
- [ ] Versioning 表（doc_id → version → content_hash → created_at）
- [ ] ApiKey 表（key_hash, user_id, agent_id, scope, trust_level, quota）
- [ ] AuditLog 表（append-only: user_id + agent_id + operation + target + timestamp）
- [ ] SQLAlchemy 声明式基类 + asyncpg 连接

### 认证
- [ ] API Key 认证中间件（FastAPI dependency）
- [ ] 完整身份链（API Key → user_id + agent_id）
- [ ] Key 生成（bcrypt + 脱敏返回）
- [ ] Key 类型（personal / agent / integration）

### 审计
- [ ] 审计日志装饰器
- [ ] 审计查询 API（按时间/用户/操作过滤）

### OpenFGA 客户端
- [ ] 客户端初始化 + 连接池
- [ ] Type 定义（四级继承：产线→能力→目录→文档）
- [ ] Check / ListObjects / Write / Delete 封装
- [ ] Conditions（L0-L4 知识等级过滤）

### 速率限制
- [ ] 按 API Key 分桶
- [ ] 滑动窗口实现

### Event Bus
- [ ] 异步事件队列（发布/订阅）
- [ ] 事件类型定义
- [ ] 事件序列化 + 持久化

## Phase 0.5

- [ ] OpenFGA 热加载 Type Definition
- [ ] 审计日志归档（冷热分离）
- [ ] Rate limit 动态配置
