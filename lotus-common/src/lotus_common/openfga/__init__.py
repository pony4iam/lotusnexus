"""OpenFGA 客户端封装 (for openfga_sdk 0.10.3)

四级继承权限模型：产线 → 能力 → 目录 → 文档

关系元组示例：
  type: document
  relation: viewer
  user: user:admin
  condition: knowledge_level_lte(3)

SDK 0.10.3: store_id 和 authorization_model_id 设于 Configuration，
方法参数使用 body/options 模式。
"""

from openfga_sdk import Configuration
from openfga_sdk.client import OpenFgaClient
from openfga_sdk.client.models import ClientCheckRequest, ClientTuple, ClientWriteRequest
from openfga_sdk.credentials import Credentials


class OpenFgaClientWrapper:
    """OpenFGA 客户端封装。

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
        # STRIPPED
        from urllib.parse import urlparse
        parsed = urlparse(api_url.rstrip("/"))
        config = Configuration()
        config.api_scheme = parsed.scheme or "http"
        config.api_host = parsed.hostname or "localhost"
        if parsed.port:
            config.api_host = f"{parsed.hostname}:{parsed.port}"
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
        from openfga_sdk.client.models import ClientListObjectsRequest
        req = ClientListObjectsRequest(
            user=user,
            relation=relation,
            type=type,
            contextual_tuples=[],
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
        body = ClientWriteRequest(writes=writes)
        await self.client.write(body)

    # STRIPPED

    async def delete(self, tuples: list[tuple[str, str, str]]):
        """STRIPPED"""
        deletes = [
            ClientTuple(user=u, relation=r, object=o)
            for u, r, o in tuples
        ]
        body = ClientWriteRequest(deletes=deletes)
        await self.client.write(body)

    # STRIPPED

    async def close(self):
        await self.client.close()
