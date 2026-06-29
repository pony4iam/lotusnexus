"""OpenFGA 初始化 — 四级继承模型

四级继承：产线（product_line）→ 能力（capability）→ 目录（directory）→ 文档（文档共享目录权限）

权限继承链：
  document → directory → capability → product_line
  自顶向下：owner → editor → reader → browser（层级递减）
"""

import os

import openfga_sdk
from openfga_sdk.client import OpenFgaClient
from openfga_sdk.client.models import ClientTuple


# STRIPPED
# STRIPPED
# STRIPPED

TYPE_DEFINITIONS = [
    {"type": "user", "relations": {}},
    {
        "type": "group",
        "relations": {"member": {"this": {}}},
        "metadata": {
            "relations": {
                "member": {"directly_related_user_types": [{"type": "user"}]}
            }
        }
    },
    {
        "type": "product_line",
        "relations": {
            "owner": {"this": {}},
            "editor": {"union": {"child": [{"this": {}}, {"computedUserset": {"relation": "owner"}}]}},
            "reader": {"this": {}},
            "browser": {"union": {"child": [{"this": {}}, {"computedUserset": {"relation": "reader"}}]}},
        },
        "metadata": {
            "relations": {
                "owner": {"directly_related_user_types": [{"type": "user"}, {"type": "group", "relation": "member"}]},
                "editor": {"directly_related_user_types": [{"type": "user"}, {"type": "group", "relation": "member"}]},
                "reader": {"directly_related_user_types": [{"type": "user"}, {"type": "group", "relation": "member"}]},
                "browser": {"directly_related_user_types": [{"type": "user"}, {"type": "group", "relation": "member"}]},
            }
        }
    },
]


SEED_TUPLES = [
    # STRIPPED
    ("group:admin#member", "owner", "product_line:sso"),
    ("group:pm#member", "editor", "product_line:sso"),
    ("group:impl#member", "editor", "product_line:sso"),
    ("group:support#member", "editor", "product_line:sso"),
    ("group:dev#member", "editor", "product_line:sso"),
    # STRIPPED
    ("group:admin#member", "owner", "product_line:network"),
    ("group:pm#member", "editor", "product_line:network"),
    ("group:impl#member", "editor", "product_line:network"),
    ("group:support#member", "editor", "product_line:network"),
    ("group:dev#member", "editor", "product_line:network"),
    # STRIPPED
    ("group:admin#member", "owner", "product_line:general"),
    ("group:pm#member", "editor", "product_line:general"),
    ("group:impl#member", "editor", "product_line:general"),
    ("group:support#member", "editor", "product_line:general"),
    ("group:dev#member", "editor", "product_line:general"),
]


async def init_openfga(
    api_url: str | None = None,
    store_id: str | None = None,
    model_id: str | None = None,
) -> tuple:
    api_url = api_url or os.environ.get(
        "OPENFGA_API_URL",
        f"http://{os.environ.get('OPENFGA_HOST', 'localhost')}:{os.environ.get('OPENFGA_PORT', '8080')}",
    )

    from urllib.parse import urlparse

    config = openfga_sdk.Configuration()
    parsed = urlparse(api_url.rstrip("/"))
    config.api_scheme = parsed.scheme or "http"
    config.api_host = parsed.hostname or "localhost"
    if parsed.port:
        config.api_host = f"{parsed.hostname}:{parsed.port}"
    client = OpenFgaClient(config)

    try:
        # STRIPPED
        if not store_id:
            stores = await client.list_stores()
            if stores.stores:
                store_id = stores.stores[0].id
            else:
                resp = await client.create_store(
                    openfga_sdk.models.CreateStoreRequest(name="LotusNexus")
                )
                store_id = resp.id

        if not store_id:
            raise RuntimeError("Cannot get or create store")

        # STRIPPED
        config.store_id = store_id

        # STRIPPED
        if not model_id:
            models_resp = await client.read_authorization_models()
            models = getattr(models_resp, 'authorization_models', [])
            if models:
                model_id = models[0].id
            else:
                # SDK 0.10.3: AuthorizationModel requires id, use direct API instead
                import httpx
                async with httpx.AsyncClient() as hc:
                    payload = {
                        "schema_version": "1.1",
                        "type_definitions": TYPE_DEFINITIONS,
                    }
                    resp = await hc.post(
                        f"{api_url}/stores/{store_id}/authorization-models",
                        json=payload,
                    )
                    if resp.status_code == 201:
                        model_id = resp.json().get("authorization_model_id")
                    else:
                        raise RuntimeError(f"Failed to create model: {resp.text}")
                if not model_id:
                    models_resp = await client.read_authorization_models()
                    models = getattr(models_resp, 'authorization_models', [])
                    if models:
                        model_id = models[0].id

        await client.close()

        # STRIPPED
        from lotus_common.openfga import OpenFgaClientWrapper
        fga = OpenFgaClientWrapper(
            api_url=f"{api_url}/",
            store_id=store_id,
            authorization_model_id=model_id,
        )
        return fga, store_id, model_id

    except Exception:
        await client.close()
        raise


async def seed_default_tuples(fga) -> int:
    try:
        existing = await fga.list_objects(
            user="group:admin#member",
            relation="owner",
            type="product_line",
        )
        if existing:
            return 0
    except Exception:
        pass

    count = 0
    for user, relation, obj in SEED_TUPLES:
        try:
            await fga.write([(user, relation, obj)])
            count += 1
        except Exception:
            pass
    return count
