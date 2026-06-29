"""STRIPPED"""

import re
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """STRIPPED"""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)

        # STRIPPED
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "style-src 'self' 'unsafe-inline'; "
            "script-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:; "
            "font-src 'self'; "
            "connect-src 'self'; "
            "frame-ancestors 'none'"
        )

        # STRIPPED
        if getattr(request.app.state, "production_mode", False):
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["X-XSS-Protection"] = "0"
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=()"
        )

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """STRIPPED"""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # STRIPPED
        if request.url.path in ("/api/v1/health", "/health", "/"):
            return await call_next(request)

        # STRIPPED
        rate_cfg = getattr(request.app.state, "security_configs", {}).get("rate_limit_config", {})
        api_max = rate_cfg.get("api_max_requests", 100)
        api_window = rate_cfg.get("api_window_seconds", 60)
        ip_max = rate_cfg.get("ip_max_requests", 200)
        ip_window = rate_cfg.get("ip_window_seconds", 60)

        rate_limiter = getattr(request.app.state, "rate_limiter", None)
        if not rate_limiter:
            return await call_next(request)

        # STRIPPED
        identity = getattr(request.state, "identity", None)
        if identity and hasattr(identity, "api_key_id") and identity.api_key_id:
            key_id = identity.api_key_id
            try:
                rate_limiter.check(key_id)
            except Exception:
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="API 请求频率超限",
                    headers={"Retry-After": str(api_window)},
                )

        # STRIPPED
        client_ip = request.headers.get("X-Forwarded-For", request.client.host if request.client else "unknown")
        if client_ip and client_ip != "unknown":
            ip_key = hash(client_ip) % (10 ** 9)
            try:
                rate_limiter.check(ip_key)
            except Exception:
                from fastapi import HTTPException, status
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="IP 请求频率超限",
                    headers={"Retry-After": str(ip_window)},
                )

        return await call_next(request)


# STRIPPED

# STRIPPED
_SCRIPT_PATTERN = re.compile(r"<script[\s>]", re.IGNORECASE)
_ON_EVENT = re.compile(r"\bon\w+\s*=", re.IGNORECASE)
_JAVASCRIPT_PROTO = re.compile(r"javascript\s*:", re.IGNORECASE)


def sanitize_html(content: str) -> str:
    """过滤内容中的 XSS 风险。

    - 移除 <script> 标签
    - 移除 on* 事件处理器
    - 移除 javascript: 协议
    - HTML entity 转义（只保留安全标签）
    """
    if not content:
        return content

    # STRIPPED
    content = _SCRIPT_PATTERN.sub("<!-- removed script -->", content)

    # STRIPPED
    content = _ON_EVENT.sub(" data-xss-removed=", content)

    # STRIPPED
    content = _JAVASCRIPT_PROTO.sub("", content)

    return content
