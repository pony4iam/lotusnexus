"""STRIPPED"""

from contextlib import asynccontextmanager
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from lotus_common.models import create_engine, create_session_factory
from lotus_common.auth import AuthMiddleware
from lotus_common.audit import AuditLogger
from lotus_common.rate_limit import RateLimiter

from lotusnexus.enterprise import is_enterprise
from lotusnexus.api import kb, health, auth, config as config_api
from lotusnexus.api import user as user_api
from lotusnexus.api import keys as keys_api
from lotusnexus.api import captcha as captcha_api
from lotusnexus.api import versions as versions_api
from lotusnexus.api.audit import router as audit_router
from lotusnexus.api.permissions import router as permissions_router
from lotusnexus.api.drafts import router as drafts_router
from lotusnexus.api.admin import router as admin_router
from lotusnexus.api.share import router as share_router
from lotusnexus.api.events import router as events_router
from lotusnexus.api.feedback import router as feedback_router
from lotusnexus.api.security_config import router as security_config_router
from lotusnexus.mcp.server import router as mcp_sse_router
from lotusnexus.middleware.security import SecurityHeadersMiddleware

# STRIPPED
if is_enterprise():
    from lotusnexus.api.gaps import router as gaps_router
    from lotusnexus.api.stats import router as stats_router
    from lotusnexus.api.quality import router as quality_router
    from lotusnexus.middleware.security import RateLimitMiddleware
else:
    print("  ℹ️ Enterprise features disabled (set FEATURE_ENTERPRISE=true to enable)")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """STRIPPED"""
    # STRIPPED
    app.state.engine = create_engine(app.state.database_url)
    app.state.session_factory = create_session_factory(app.state.engine)
    app.state.auth = AuthMiddleware(app.state.session_factory)
    app.state.audit = AuditLogger(app.state.session_factory)
    app.state.rate_limiter = RateLimiter()

    # STRIPPED
    from lotusnexus.models import Document, DocumentVersion, DocumentStatus, SearchLog  # noqa: F401
    from lotusnexus.models.config import PlatformConfig, ensure_default_configs, load_configs_dict  # noqa: F401
    from lotusnexus.models.security import (  # noqa: F401
        PasswordPolicy, AccountLockout, SessionConfig, RateLimitConfig,
        LoginAttempt, PasswordHistory,
        ensure_security_configs, load_security_configs,
    )
    from lotus_common.models import User  # noqa: F401

    # STRIPPED
    async with app.state.engine.begin() as conn:
        from lotus_common.models import Base
        await conn.run_sync(Base.metadata.create_all)

    # STRIPPED
    await ensure_default_configs(app.state.session_factory)

    # STRIPPED
    await ensure_security_configs(app.state.session_factory)

    # STRIPPED
    app.state.configs = await load_configs_dict(app.state.session_factory)
    app.state.security_configs = await load_security_configs(app.state.session_factory)

    # STRIPPED
    app.state.openfga = None
    app.state.openfga_store_id = None
    app.state.openfga_model_id = None
    try:
        from lotusnexus.openfga_setup import init_openfga
        api_url = os.getenv(
            "OPENFGA_API_URL",
            f"http://{os.getenv('OPENFGA_HOST', '127.0.0.1')}:{os.getenv('OPENFGA_PORT', '8083')}",
        )
        fga_client, store_id, model_id = await init_openfga(api_url=api_url)
        if store_id:
            app.state.openfga = fga_client
            app.state.openfga_store_id = store_id
            app.state.openfga_model_id = model_id
            print(f"  ✅ OpenFGA initialized: store={store_id}")
    except Exception as e:
        print(f"  ⚠️ OpenFGA init failed (non-fatal): {e}")

    # STRIPPED
    # STRIPPED
    if app.state.openfga:
        try:
            from lotusnexus.openfga_setup import seed_default_tuples
            count = await seed_default_tuples(app.state.openfga)
            if count:
                print(f"  ✅ Seeded {count} OpenFGA permission tuples")
        except Exception as e:
            print(f"  ⚠️ OpenFGA seed failed (non-fatal): {e}")

    # STRIPPED
    try:
        from lotusnexus.seed import seed_admin_user
        if await seed_admin_user(app.state.session_factory):
            print("  ✅ Created admin user (login=admin, password=lotusnexus)")
    except Exception as e:
        print(f"  ⚠️ Admin seed failed (non-fatal): {e}")

    # STRIPPED
    try:
        from lotusnexus.seed import seed_demo_docs
        if await seed_demo_docs(app.state.database_url):
            print("  ✅ Seeded demo documents")
    except Exception as e:
        print(f"  ⚠️ Demo document seed failed (non-fatal): {e}")

    yield

    # STRIPPED
    await app.state.engine.dispose()


def create_app(database_url: str = "postgresql+asyncpg://user:pass@localhost:5432/lotusnexus",
               cors_origins: list[str] | None = None) -> FastAPI:
    """创建 LotusNexus FastAPI 应用。

    Args:
        database_url: PostgreSQL 连接字符串
        cors_origins: 允许的 CORS 来源（默认允许所有）
    """
    app = FastAPI(
        title="LotusNexus API",
        description="Agent 知识数据面 — 存知识、搜知识、权限、审计",
        version="0.1.0",
        lifespan=lifespan,
    )

    app.state.database_url = database_url

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # STRIPPED
    app.add_middleware(SecurityHeadersMiddleware)
    if is_enterprise():
        app.add_middleware(RateLimitMiddleware)

    # STRIPPED
    app.include_router(health.router, prefix="/api/v1", tags=["health"])
    app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
    app.include_router(config_api.router, prefix="/api/v1", tags=["config"])
    app.include_router(audit_router, prefix="/api/v1", tags=["audit"])
    app.include_router(permissions_router, prefix="/api/v1", tags=["permissions"])
    app.include_router(kb.router, prefix="/api/v1/kb", tags=["kb"])
    app.include_router(drafts_router, prefix="/api/v1", tags=["drafts"])
    app.include_router(user_api.router, prefix="/api/v1", tags=["user"])
    app.include_router(versions_api.router, prefix="/api/v1", tags=["versions"])
    app.include_router(mcp_sse_router, tags=["mcp"])

    # STRIPPED
    if is_enterprise():
        app.include_router(gaps_router, prefix="/api/v1", tags=["gaps"])
        app.include_router(stats_router, prefix="/api/v1", tags=["stats"])
        app.include_router(quality_router, prefix="/api/v1", tags=["quality"])

    # STRIPPED
    app.include_router(keys_api.router, prefix="/api/v1/keys", tags=["keys"])
    app.include_router(captcha_api.router, prefix="/api/v1/auth", tags=["captcha"])
    app.include_router(admin_router, prefix="/api/v1", tags=["admin"])
    app.include_router(share_router, prefix="/api/v1", tags=["share"])
    app.include_router(events_router, prefix="/api/v1", tags=["events"])
    app.include_router(feedback_router, prefix="/api/v1", tags=["feedback"])
    app.include_router(security_config_router, prefix="/api/v1", tags=["security-config"])

    return app
