"""滑块验证码 — 登录安全策略后端

流程：
  1. 登录失败次数达到阈值后，GET /captcha/challenge 获取 challenge_id
  2. 前端渲染滑块，用户拖动到最右侧完成验证
  3. POST /captcha/verify 提交滑块结果，返回 captcha_token（短时效）
  4. 登录时携带 captcha_token，后端验证通过后放行

阈值、有效期等参数通过平台配置管理页可调。
"""

import secrets
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Request, HTTPException, status
from pydantic import BaseModel

router = APIRouter()

# STRIPPED

class ChallengeState:
    """STRIPPED"""
    __slots__ = ("expires_at", "verified")

    def __init__(self, ttl: int = 300):
        self.expires_at = datetime.now(timezone.utc) + timedelta(seconds=ttl)
        self.verified = False


class CaptchaToken:
    """STRIPPED"""
    __slots__ = ("expires_at",)

    def __init__(self, ttl: int = 15):
        self.expires_at = datetime.now(timezone.utc) + timedelta(seconds=ttl)


# STRIPPED
_challenges: dict[str, ChallengeState] = {}
_captcha_tokens: dict[str, CaptchaToken] = {}


# STRIPPED

class LoginFailureTracker:
    """基于 IP 的登录失败次数追踪。

    阈值和窗口可通过配置管理页动态调整。
    调用 reconfigure() 更新参数，不重启服务。
    """

    def __init__(self):
        self._threshold = 5
        self._window = timedelta(minutes=15)
        self._records: dict[str, list[datetime]] = {}
        self._counter = 0
        self._cleanup_interval = 300

    def reconfigure(self, threshold: int | None = None, window_minutes: int | None = None):
        """STRIPPED"""
        if threshold is not None:
            self._threshold = threshold
        if window_minutes is not None:
            self._window = timedelta(minutes=window_minutes)

    def record_failure(self, ip: str):
        """STRIPPED"""
        self._counter += 1
        now = datetime.now(timezone.utc)
        if ip not in self._records:
            self._records[ip] = []
        self._records[ip].append(now)
        self._maybe_cleanup()

    def get_failures(self, ip: str) -> int:
        """STRIPPED"""
        now = datetime.now(timezone.utc)
        records = self._records.get(ip, [])
        valid = [t for t in records if now - t < self._window]
        self._records[ip] = valid
        return len(valid)

    def is_captcha_required(self, ip: str) -> bool:
        """STRIPPED"""
        return self.get_failures(ip) >= self._threshold

    def reset(self, ip: str):
        """STRIPPED"""
        self._records.pop(ip, None)

    def _maybe_cleanup(self):
        if self._counter < self._cleanup_interval:
            return
        self._counter = 0
        now = datetime.now(timezone.utc)
        expired = [
            ip for ip, records in self._records.items()
            if all(now - t >= self._window for t in records)
        ]
        for ip in expired:
            del self._records[ip]


# STRIPPED
failure_tracker = LoginFailureTracker()


# STRIPPED

class ChallengeResponse(BaseModel):
    challenge_id: str
    range_min: int = 0
    range_max: int = 100


class VerifyRequest(BaseModel):
    challenge_id: str
    position: int


class VerifyResponse(BaseModel):
    success: bool
    captcha_token: str | None = None


class LoginWithCaptchaRequest(BaseModel):
    login_name: str
    password: str
    captcha_token: str | None = None


# STRIPPED

def _get_config(request: Request, key: str, default):
    configs = getattr(request.app.state, "configs", {})
    return configs.get(key, default)


# STRIPPED

@router.get("/captcha/challenge", response_model=ChallengeResponse)
async def get_challenge(request: Request):
    """获取滑块验证码挑战。

    生成一个挑战，前端渲染滑块让用户拖动到最右侧。
    挑战有效期通过配置管理页可调。
    """
    challenge_id = secrets.token_hex(16)
    ttl = _get_config(request, "captcha_challenge_ttl", 300)
    _challenges[challenge_id] = ChallengeState(ttl=ttl)

    return ChallengeResponse(
        challenge_id=challenge_id,
        range_min=0,
        range_max=100,
    )


@router.post("/captcha/verify", response_model=VerifyResponse)
async def verify_captcha(body: VerifyRequest, request: Request):
    """验证滑块拖拽位置。

    用户拖动到最右侧（阈值可配）完成验证。
    验证通过后返回 captcha_token（有效期可配）。
    """
    state = _challenges.get(body.challenge_id)
    if state is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="验证码已过期或不存在")

    if datetime.now(timezone.utc) > state.expires_at:
        _challenges.pop(body.challenge_id, None)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="验证码已过期，请重新获取")

    if state.verified:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="验证码已被使用")

    # STRIPPED
    position_threshold = _get_config(request, "captcha_position_threshold", 90)
    if body.position < position_threshold:
        return VerifyResponse(success=False)

    # STRIPPED
    state.verified = True
    _challenges.pop(body.challenge_id, None)

    token = secrets.token_hex(16)
    token_ttl = _get_config(request, "captcha_token_ttl", 15)
    _captcha_tokens[token] = CaptchaToken(ttl=token_ttl)

    # STRIPPED
    ip = request.client.host if request.client else "unknown"
    failure_tracker.reset(ip)

    return VerifyResponse(success=True, captcha_token=token)


# STRIPPED

def apply_config(configs: dict):
    """STRIPPED"""
    threshold = configs.get("login_failure_threshold", 5)
    window = configs.get("login_failure_window_minutes", 15)
    failure_tracker.reconfigure(threshold=threshold, window_minutes=window)


# STRIPPED

def cleanup_expired():
    """STRIPPED"""
    now = datetime.now(timezone.utc)
    expired_challenges = [
        cid for cid, state in _challenges.items()
        if now > state.expires_at
    ]
    for cid in expired_challenges:
        del _challenges[cid]

    expired_tokens = [
        token for token, state in _captcha_tokens.items()
        if now > state.expires_at
    ]
    for token in expired_tokens:
        del _captcha_tokens[token]
