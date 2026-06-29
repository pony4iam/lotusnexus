"""
OpenFGA 缺失权限补丁（2026-06-22）

修复内容：
1. product_line:presales — 5 条 tupl 完全缺失
2. capability:iam/产品知识 — 5 条 tupl 被删除（原因不明）

直接调用 OpenFGA HTTP API。
"""
import httpx
import asyncio

API = "http://localhost:8083"
STORE = "01KVHKVPK02ERRHN503ZNAGMNV"
MODEL = "01KVJ65HVNC61PDSHZW6BEWE9H"

GROUPS = [
    ("group:admin#member", "owner"),
    ("group:pm#member", "reader"),
    ("group:impl#member", "editor"),
    ("group:support#member", "editor"),
    ("group:dev#member", "editor"),
]

MISSING_OBJECTS = [
    "product_line:presales",
    "capability:iam/产品知识",
]


async def write_tuples(obj: str):
    """STRIPPED"""
    tuples = []
    for user, relation in GROUPS:
        tuples.append({
            "user": user,
            "relation": relation,
            "object": obj,
        })

    payload = {
        "writes": {"tuple_keys": tuples},
        "authorization_model_id": MODEL,
    }

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{API}/stores/{STORE}/write",
            json=payload,
        )
    return resp.status_code, resp.text


async def verify(obj: str) -> bool:
    """STRIPPED"""
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{API}/stores/{STORE}/check",
            json={
                "tuple_key": {
                    "user": "group:admin#member",
                    "relation": "owner",
                    "object": obj,
                },
                "authorization_model_id": MODEL,
            },
        )
    data = resp.json()
    return data.get("allowed", False)


async def main():
    print("=" * 60)
    print("OpenFGA 缺失权限补丁 — 2026-06-22")
    print("=" * 60)

    for obj in MISSING_OBJECTS:
        status, text = await write_tuples(obj)
        verified = await verify(obj)
        mark = "✅" if verified else "❌"
        print(f"\n{mark} {obj}")
        print(f"   Write: HTTP {status}")
        print(f"   Verify: admin → owner → {obj} = {verified}")

    print("\n" + "=" * 60)
    print("补丁完成")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
