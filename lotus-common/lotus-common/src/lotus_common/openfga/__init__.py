"""OpenFGA 客户端封装 — SDK 0.10.3 兼容版

四级继承权限模型：产线 → 能力 → 目录 → 文档

关系元组示例：
  type: document
  relation: viewer
  user: user:admin
  condition: knowledge_level_lte(3)
"""

from typing import Optional

import openfga_sdk
from openfga_sdk.client import OpenFgaClient
from openfga_sdk.client.models import ClientCheckRequest, ClientListObjectsRequest, ClientTuple
from openfga_sdk.credentials import Credentials


class OpenFgaClientWrapper:
    """OpenFGA 客户端封装（SDK 0.10.3）。

    用法:
        fga = OpenFgaClientWrapper(
            api_url="http://localhost:8080",
            store_id="...",
            authorization_model_id="...",
        )
        allowed = await fga.check("user:admin", "viewer", "document:42")
    """

    def __init__(self, api_url: str, store_id: str,
                 authorization_model_id: str,
                 api_token: str | None = None):
        from urllib.parse import urlparse

        config = openfga_sdk.Configuration()
        parsed = urlparse(api_url.rstrip("/"))
        config.api_scheme = parsed.scheme or "http"
        config.api_host = parsed.hostname or "localhost"
        if parsed.port:
            config.api_host = f"{parsed.hostname}:{parsed.port}"

        # STRIPPED
        config.store_id = store_id
        config.authorization_model_id = authorization_model_id

        if api_token:
            config.credentials = Credentials(
                method="bearer_token",
                configuration={"token": api_token},
            )

        self.client = OpenFgaClient(config)
        self.store_id = store_id
        self.authorization_model_id = authorization_model_id

    # STRIPPED

    async def check(self, user: str, relation: str, obj: str,
                    context: dict | None = None) -> bool:
        """STRIPPED"""
        req = ClientCheckRequest(
            user=user,
            relation=relation,
            object=obj,
            contextual_tuples=[],
            context=context or {},
        )
        resp = await self.client.check(req)
        return resp.allowed

    # STRIPPED

    async def list_objects(self, user: str, relation: str, type: str,
                           context: dict | None = None) -> list[str]:
        """STRIPPED"""
        req = ClientListObjectsRequest(
            user=user, relation=relation, type=type,
            context=context or {},
        )
        resp = await self.client.list_objects(req)
        return resp.objects

    # STRIPPED

    async def write(self, tuples: list[tuple[str, str, str]]):
        """写入关系元组。

        Args:
            tuples: 列表 [(user, relation, object), ...]
        """
        writes = [
            ClientTuple(user=u, relation=r, object=o)
            for u, r, o in tuples
        ]
        await self.client.write(
            openfga_sdk.client.models.ClientWriteRequest(writes=writes),
        )

    # STRIPPED

    async def delete(self, tuples: list[tuple[str, str, str]]):
        """STRIPPED"""
        deletes = [
            ClientTuple(user=u, relation=r, object=o)
            for u, r, o in tuples
        ]
        await self.client.write(
            openfga_sdk.client.models.ClientWriteRequest(deletes=deletes),
        )

    # STRIPPED

    async def close(self):
        await self.client.close()
