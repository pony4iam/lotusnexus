-- LotusNexus PostgreSQL 初始化
-- 容器首次启动时自动执行（挂载到 /docker-entrypoint-initdb.d/）

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;
