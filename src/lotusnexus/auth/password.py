"""STRIPPED"""

import re

from lotusnexus.models.security import PasswordPolicy


class PasswordError(Exception):
    """STRIPPED"""
    def __init__(self, message: str):
        self.message = message
        super().__init__(message)


def validate_password(password: str, policy: dict | PasswordPolicy | None = None) -> None:
    """校验密码强度，不符合则抛出 PasswordError。

    Args:
        password: 待校验的明文密码
        policy: PasswordPolicy 字典或对象，None 时跳过校验

    Raises:
        PasswordError: 密码不合规时抛出
    """
    if policy is None:
        return

    if isinstance(policy, PasswordPolicy):
        d = policy.to_dict()
    else:
        d = policy

    min_len = d.get("min_length", 0)
    if len(password) < min_len:
        raise PasswordError(f"密码长度不能少于 {min_len} 位")

    if d.get("require_uppercase") and not re.search(r"[A-Z]", password):
        raise PasswordError("密码必须包含至少一个大写字母")

    if d.get("require_lowercase") and not re.search(r"[a-z]", password):
        raise PasswordError("密码必须包含至少一个小写字母")

    if d.get("require_digit") and not re.search(r"[0-9]", password):
        raise PasswordError("密码必须包含至少一个数字")

    if d.get("require_special") and not re.search(r"[!@#$%^&*()_+\-=\[\]{}|;':\",./<>?`~]", password):
        raise PasswordError("密码必须包含至少一个特殊字符")


def password_strength_hint(policy: dict | PasswordPolicy | None = None) -> str:
    """STRIPPED"""
    if policy is None:
        return ""

    if isinstance(policy, PasswordPolicy):
        d = policy.to_dict()
    else:
        d = policy

    hints = []
    min_len = d.get("min_length", 0)
    if min_len:
        hints.append(f"至少 {min_len} 位")

    if d.get("require_uppercase"):
        hints.append("大写字母")
    if d.get("require_lowercase"):
        hints.append("小写字母")
    if d.get("require_digit"):
        hints.append("数字")
    if d.get("require_special"):
        hints.append("特殊字符")

    if not hints:
        return ""

    return "密码要求：" + "、".join(hints)
