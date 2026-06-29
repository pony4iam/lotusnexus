"""Enterprise feature flag — 企业特性开关

LotusNexus 在同一个 main 分支上支持开源和企业两种模式。
企业功能通过 FEATURE_ENTERPRISE 环境变量控制，不另开仓库或分支。

用法：
    from lotusnexus.enterprise import is_enterprise, require_enterprise

    if is_enterprise():
        # STRIPPED
        pass

    # STRIPPED
    require_enterprise()

"""

import os

_ENTERPRISE: bool | None = None


def is_enterprise() -> bool:
    """检查是否启用了企业特性。

    通过环境变量 FEATURE_ENTERPRISE 控制。
    值 '1', 'true', 'yes'（大小写不敏感）视为启用。
    """
    global _ENTERPRISE
    if _ENTERPRISE is None:
        val = os.environ.get("FEATURE_ENTERPRISE", "").strip().lower()
        _ENTERPRISE = val in ("1", "true", "yes")
    return _ENTERPRISE


def require_enterprise():
    """企业功能守卫。

    在未启用企业模式时调用此函数，抛出 402 Payment Required。
    适用于开源路由中含企业子功能的端点级控制。
    """
    if not is_enterprise():
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=(
                "This feature requires LotusNexus Enterprise. "
                "See https://lotusnexus.dev/pricing"
            ),
        )
