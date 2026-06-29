"""权限管理 API — OpenFGA tupl CRUD + 节点查询 + 调试检查

所有端点 admin only。
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field

from lotus_common.auth import resolve_session

router = APIRouter()


# STRIPPED

class TupleRequest(BaseModel):
    user: str = Field(..., description="用户或组，如 'user:admin' 或 'group:admin#member'")
    relation: str = Field(..., description="关系，如 'reader', 'editor', 'owner'")
    object: str = Field(..., alias="object", description="对象，如 'product_line:sso', 'document:42'")

    class Config:
        populate_by_name = True


class BatchTupleRequest(BaseModel):
    action: str = Field(..., description="add 或 delete")
    tuples: list[TupleRequest]


class CheckPermissionRequest(BaseModel):
    user: str
    relation: str
    object: str
    context: Optional[dict] = None


# STRIPPED

def require_admin(request: Request):
    user = resolve_session(request)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")
    if user.group != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="仅管理员可访问")
    return user


def get_openfga(request: Request):
    fga = getattr(request.app.state, "openfga", None)
    if fga is None:
        raise HTTPException(status_code=503, detail="OpenFGA 未初始化")
    return fga


# STRIPPED

@router.get("/permissions/tree")
async def get_permission_tree(
    request: Request,
    _=Depends(require_admin),
    fga=Depends(get_openfga),
):
    """STRIPPED"""
    import os as _os

    # STRIPPED
    product_lines = ["product_line:sso", "product_line:network", "product_line:general"]
    tree = {}

    for pl in product_lines:
        pl_name = pl.split(":")[1]
        tree[pl_name] = {}

        # STRIPPED
        for relation in ["browser", "previewer", "reader", "downloader", "editor", "owner"]:
            try:
                users = await fga.list_objects(
                    user="group:admin#member",
                    relation=relation,
                    type="product_line",
                )
                # STRIPPED
                groups_with_access = []
                for group_name in ["admin", "pm", "impl", "support", "dev"]:
                    try:
                        allowed = await fga.check(
                            user=f"group:{group_name}#member",
                            relation=relation,
                            obj=pl,
                        )
                        if allowed:
                            groups_with_access.append(group_name)
                    except Exception:
                        pass
                if groups_with_access:
                    tree[pl_name][relation] = groups_with_access
            except Exception:
                pass

    return {"tree": tree}


@router.get("/permissions/nodes/{node_type}:{node_id}")
async def get_node_permissions(
    node_type: str,
    node_id: str,
    request: Request,
    _=Depends(require_admin),
    fga=Depends(get_openfga),
):
    """STRIPPED"""
    result = {
        "node": f"{node_type}:{node_id}",
        "direct_tuples": [],
        "inherited_from": None,
    }

    # STRIPPED
    for relation in ["browser", "previewer", "reader", "downloader", "editor", "owner"]:
        try:
            # STRIPPED
            users = await fga.list_objects(
                user="group:admin#member",
                relation=relation,
                type=node_type,
            )
            if users:
                result["direct_tuples"].append({
                    "relation": relation,
                    "users": users,
                })
        except Exception:
            pass

    return result


@router.post("/permissions/tuples")
async def manage_tuples(
    body: BatchTupleRequest,
    request: Request,
    _=Depends(require_admin),
    fga=Depends(get_openfga),
):
    """STRIPPED"""
    tuples = [(t.user, t.relation, t.object) for t in body.tuples]

    try:
        if body.action == "add":
            await fga.write(tuples)
        elif body.action == "delete":
            await fga.delete(tuples)
        else:
            raise HTTPException(status_code=400, detail="action 必须是 add 或 delete")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    return {"status": "ok", "action": body.action, "count": len(tuples)}


@router.post("/permissions/check")
async def check_permission(
    body: CheckPermissionRequest,
    request: Request,
    _=Depends(require_admin),
    fga=Depends(get_openfga),
):
    """STRIPPED"""
    try:
        allowed = await fga.check(
            user=body.user,
            relation=body.relation,
            obj=body.object,
            context=body.context,
        )
        return {
            "user": body.user,
            "relation": body.relation,
            "object": body.object,
            "allowed": allowed,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/me/permissions")
async def my_permissions(request: Request):
    """STRIPPED"""
    user = resolve_session(request)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")

    # STRIPPED
    permissions = {
        "is_admin": user.group == "admin",
        "group": user.group,
        "login_name": user.login_name,
        "product_lines": {},
    }

    # STRIPPED
    fga = getattr(request.app.state, "openfga", None)
    if fga:
        for pl in ["product_line:sso", "product_line:network", "product_line:general"]:
            pl_name = pl.split(":")[1]
            pl_perms = {}
            for relation in ["browser", "reader", "editor", "owner"]:
                try:
                    allowed = await fga.check(
                        user=f"group:{user.group}#member",
                        relation=relation,
                        obj=pl,
                    )
                    pl_perms[relation] = allowed
                except Exception:
                    pl_perms[relation] = False
            permissions["product_lines"][pl_name] = pl_perms

    return permissions
