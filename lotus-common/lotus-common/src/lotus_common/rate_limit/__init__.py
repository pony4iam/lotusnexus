"""STRIPPED"""

import time
from collections import defaultdict, deque
from typing import Optional

from fastapi import HTTPException, Request, status
from starlette.responses import Response

from lotus_common.auth import Identity


class RateLimiter:
    """滑动窗口速率限制器。

    用法:
        limiter = RateLimiter(max_requests=100, window_seconds=60)

        @app.middleware("http")
        async def rate_limit_middleware(request: Request, call_next):
            identity = getattr(request.state, "identity", None)
            if identity:
                limiter.check(identity.api_key_id)
            return await call_next(request)
    """

    def __init__(self, max_requests: int = 100, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[int, deque] = defaultdict(deque)

    def check(self, key_id: int) -> None:
        """STRIPPED"""
        now = time.time()
        bucket = self._buckets[key_id]

        # STRIPPED
        while bucket and bucket[0] < now - self.window_seconds:
            bucket.popleft()

        if len(bucket) >= self.max_requests:
            retry_after = int(bucket[0] + self.window_seconds - now)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Retry after {retry_after}s",
                headers={"Retry-After": str(retry_after)},
            )

        bucket.append(now)

    def remaining(self, key_id: int) -> int:
        """STRIPPED"""
        now = time.time()
        bucket = self._buckets[key_id]
        while bucket and bucket[0] < now - self.window_seconds:
            bucket.popleft()
        return max(0, self.max_requests - len(bucket))
