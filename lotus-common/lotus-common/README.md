# lotus-common

共享后端基础设施库——API Key 认证、审计日志、数据库模型、OpenFGA 客户端、速率限制、Event Bus。

## 依赖

- Python 3.11+
- FastAPI / Pydantic
- PostgreSQL (asyncpg)
- OpenFGA client

## 目录

```
lotus-common/
├── src/lotus_common/
│   ├── __init__.py
│   ├── models/         # 数据库模型（声明式基类，不含迁移）
│   ├── auth/           # API Key 认证 + 身份链
│   ├── audit/          # 审计日志（append-only）
│   ├── openfga/        # OpenFGA 客户端封装
│   ├── event_bus/      # 异步事件队列
│   └── rate_limit/     # 速率限制
├── tests/
├── pyproject.toml
└── CHANGES.md
```
