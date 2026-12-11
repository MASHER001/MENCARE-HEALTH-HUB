from typing import Any
import re
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from supabase_auth.errors import AuthApiError

from app.core.dependencies import require_admin_user
from app.core.security import assert_permission, user_role
from app.database.queries import record_admin_audit
from app.database.supabase_client import get_admin_client
from app.schemas.content import AdminInviteRequest, AdminUpdateRequest, SystemSettingUpdate
from app.services.content_service import dashboard_summary, list_system_settings, update_system_setting

router = APIRouter(tags=["Admin"])


def _protect_last_administrator(target_account: dict[str, Any]) -> None:
    if not target_account.get("is_active"):
        return
    target_role = (target_account.get("admin_roles") or {}).get("name")
    if target_role not in {"administrator", "super_admin", "admin"}:
        return
    active_accounts = (
        get_admin_client()
        .table("admin_accounts")
        .select("user_id,admin_roles:mc_admin_roles(name)")
        .eq("is_active", True)
        .execute()
        .data
        or []
    )
    active_administrators = [
        account
        for account in active_accounts
        if (account.get("admin_roles") or {}).get("name")
        in {"administrator", "super_admin", "admin"}
    ]
    if len(active_administrators) <= 1:
        raise HTTPException(
            status_code=409,
            detail="The last active administrator cannot be demoted, deactivated, or deleted.",
        )


@router.get("/admin/me", summary="Return the currently authenticated admin profile")
def get_admin_profile(user=Depends(require_admin_user)):
    account = user.get("admin_account") or {}
    role_row = account.get("admin_roles") or {}
    permissions = role_row.get("permissions")
    if not isinstance(permissions, list):
        from app.core.security import ROLE_PERMISSIONS

        permissions = sorted(ROLE_PERMISSIONS.get(user_role(user), set()))
    return {
        "id": user.get("id"),
        "email": user.get("email"),
        "role": user_role(user),
        "is_active": (user.get("app_metadata") or {}).get("is_active", True),
        "created_at": user.get("created_at"),
        "last_sign_in_at": user.get("last_sign_in_at"),
        "permissions": permissions,
        "is_admin": True,
    }


@router.get(
    "/admin/dashboard",
    summary="Administrative content and activity statistics",
)
def get_admin_dashboard(user=Depends(require_admin_user)):
    del user
    return dashboard_summary()


@router.get(
    "/admin/settings",
    summary="List administrative system settings",
)
def get_system_settings(user=Depends(require_admin_user)):
    assert_permission(user, "system:manage")
    return list_system_settings()


@router.put(
    "/admin/settings/{key}",
    summary="Create or update a system setting",
)
def put_system_setting(
    key: str,
    payload: SystemSettingUpdate,
    user=Depends(require_admin_user),
):
    assert_permission(user, "system:manage")
    if not re.fullmatch(r"[A-Za-z0-9_]{1,80}", key):
        raise HTTPException(status_code=422, detail="Invalid setting key.")
    return update_system_setting(key, payload.value, str(user["id"]))


@router.get(
    "/admin/users",
    summary="List administrator accounts",
)
def list_admin_users(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=100),
    user=Depends(require_admin_user),
):
    assert_permission(user, "admins:manage")
    client = get_admin_client()
    accounts = (
        client
        .table("admin_accounts")
        .select("user_id,is_active,admin_roles:mc_admin_roles(name)")
        .order("created_at", desc=True)
        .range((page - 1) * limit, page * limit - 1)
        .execute()
        .data
        or []
    )
    result: list[dict[str, Any]] = []
    for account in accounts:
        auth_result = client.auth.admin.get_user_by_id(account["user_id"])
        auth_user = getattr(auth_result, "user", None) or auth_result
        role_row = account.get("admin_roles") or {}
        result.append(
            {
                "id": str(auth_user.id),
                "email": auth_user.email,
                "role": role_row.get("name"),
                "is_active": account["is_active"],
            }
        )
    return result


@router.post(
    "/admin/users",
    status_code=status.HTTP_201_CREATED,
    summary="Invite a new administrator",
)
def invite_admin(
    payload: AdminInviteRequest,
    user=Depends(require_admin_user),
):
    assert_permission(user, "admins:manage")
    admin = get_admin_client().auth.admin
    try:
        response = admin.invite_user_by_email(str(payload.email))
    except AuthApiError as exc:
        failure_status = 409 if getattr(exc, "status", None) in {400, 422} else 502
        raise HTTPException(
            status_code=failure_status,
            detail="The administrator invitation could not be created for this email.",
        ) from exc
    invited_user = getattr(response, "user", None)
    if invited_user is None:
        raise HTTPException(status_code=502, detail="The administrator invitation could not be created.")
    updated = admin.update_user_by_id(
        str(invited_user.id),
        {
            "app_metadata": {
                **(getattr(invited_user, "app_metadata", None) or {}),
                "role": payload.role,
                "is_active": True,
            }
        },
    )
    account = getattr(updated, "user", None) or updated
    role_rows = (
        get_admin_client()
        .table("admin_roles")
        .select("id")
        .eq("name", payload.role)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not role_rows:
        raise HTTPException(status_code=500, detail="The requested administrator role is not configured.")
    get_admin_client().table("admin_accounts").insert(
        {
            "user_id": str(account.id),
            "role_id": role_rows[0]["id"],
            "is_active": True,
            "created_by": str(user["id"]),
        }
    ).execute()
    record_admin_audit(str(user["id"]), "admin.invited", "administrator", str(account.id))
    return {
        "id": str(account.id),
        "email": account.email,
        "role": payload.role,
        "is_active": True,
    }


@router.put(
    "/admin/users/{user_id}",
    summary="Update an administrator role or active status",
)
def update_admin(
    user_id: UUID,
    payload: AdminUpdateRequest,
    user=Depends(require_admin_user),
):
    assert_permission(user, "admins:manage")
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="No fields were provided for update.")
    if any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Administrator fields cannot be null.")
    admin = get_admin_client().auth.admin
    existing = (
        get_admin_client()
        .table("admin_accounts")
        .select("user_id,is_active,admin_roles:mc_admin_roles(name)")
        .eq("user_id", str(user_id))
        .limit(1)
        .execute()
        .data
        or []
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Administrator account not found.")
    existing_account = existing[0]
    target_role = (existing_account.get("admin_roles") or {}).get("name")
    target_will_lose_admin = (
        ("role" in changes and changes["role"] not in {"administrator"})
        or changes.get("is_active") is False
    )
    if target_role in {"administrator", "super_admin", "admin"} and target_will_lose_admin:
        _protect_last_administrator(existing_account)
    target_response = admin.get_user_by_id(str(user_id))
    target = getattr(target_response, "user", None) or target_response
    metadata = dict(getattr(target, "app_metadata", None) or {})
    if "role" in changes:
        role_name = changes.pop("role")
        role_rows = (
            get_admin_client()
            .table("admin_roles")
            .select("id")
            .eq("name", role_name)
            .limit(1)
            .execute()
            .data
            or []
        )
        if not role_rows:
            raise HTTPException(status_code=422, detail="The requested administrator role is not configured.")
        metadata["role"] = role_name
        get_admin_client().table("admin_accounts").update(
            {"role_id": role_rows[0]["id"]}
        ).eq("user_id", str(user_id)).execute()
    if "is_active" in changes:
        is_active = changes.pop("is_active")
        metadata["is_active"] = is_active
        get_admin_client().table("admin_accounts").update(
            {"is_active": is_active}
        ).eq("user_id", str(user_id)).execute()
    updated_response = admin.update_user_by_id(
        str(user_id), {"app_metadata": metadata}
    )
    account = getattr(updated_response, "user", None) or updated_response
    record_admin_audit(str(user["id"]), "admin.updated", "administrator", str(user_id))
    return {
        "id": str(account.id),
        "email": account.email,
        "role": metadata.get("role"),
        "is_active": metadata.get("is_active", True),
    }


@router.delete(
    "/admin/users/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an administrator account",
)
def delete_admin(
    user_id: UUID,
    user=Depends(require_admin_user),
):
    assert_permission(user, "admins:manage")
    if str(user_id) == str(user.get("id")):
        raise HTTPException(status_code=409, detail="Administrators cannot delete their own account.")
    existing = (
        get_admin_client()
        .table("admin_accounts")
        .select("user_id,is_active,admin_roles:mc_admin_roles(name)")
        .eq("user_id", str(user_id))
        .limit(1)
        .execute()
        .data
        or []
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Administrator account not found.")
    _protect_last_administrator(existing[0])
    get_admin_client().auth.admin.delete_user(str(user_id))
    record_admin_audit(str(user["id"]), "admin.deleted", "administrator", str(user_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
