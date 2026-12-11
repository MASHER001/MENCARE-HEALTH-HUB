from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import httpx
import jwt
from supabase_auth.errors import AuthApiError

from app.core.config import settings
from app.database.supabase_client import get_admin_client

bearer_scheme = HTTPBearer(auto_error=False)
logger = logging.getLogger(__name__)

ADMIN_ROLES = {
    "admin",
    "administrator",
    "super_admin",
    "editor",
    "reviewer",
}

ROLE_PERMISSIONS = {
    "admin": {"*"},
    "administrator": {"*"},
    "super_admin": {"*"},
    "editor": {
        "content:read",
        "content:write",
        "campaigns:read",
        "campaigns:write",
        "facilities:read",
        "facilities:write",
        "enquiries:read",
        "knowledge:read",
        "knowledge:write",
    },
    "reviewer": {
        "content:read",
        "content:review",
        "campaigns:read",
        "knowledge:read",
        "knowledge:review",
    },
}


def _as_user_mapping(user: Any) -> dict[str, Any]:
    if isinstance(user, dict):
        return user
    if user is None:
        return {}
    if hasattr(user, "model_dump"):
        payload = user.model_dump()
        if isinstance(payload, dict):
            return payload
    return {
        key: getattr(user, key)
        for key in ("id", "email", "role", "app_metadata", "user_metadata")
        if hasattr(user, key)
    }


def user_has_admin_role(user: Any) -> bool:
    """Only trust Supabase app_metadata, which users cannot edit themselves."""
    user_map = _as_user_mapping(user)
    if not user_map:
        return False

    metadata = user_map.get("app_metadata")
    if not isinstance(metadata, dict) or metadata.get("is_active") is False:
        return False
    role = str(metadata.get("role", "")).strip().lower()
    claim_names = {name.lower() for name in settings.ADMIN_ROLE_CLAIM_NAMES if name}
    return role in ADMIN_ROLES or role in claim_names


def user_role(user: Any) -> str:
    user_map = _as_user_mapping(user)
    account = user_map.get("admin_account")
    if isinstance(account, dict):
        role = account.get("admin_roles")
        if isinstance(role, dict) and role.get("name"):
            return str(role["name"]).lower()
    metadata = user_map.get("app_metadata")
    if isinstance(metadata, dict):
        return str(metadata.get("role", "")).strip().lower()
    return ""


def assert_permission(user: Any, permission: str) -> None:
    user_map = _as_user_mapping(user)
    account = user_map.get("admin_account")
    role_row = account.get("admin_roles") if isinstance(account, dict) else None
    stored_permissions = role_row.get("permissions") if isinstance(role_row, dict) else None
    permissions = (
        set(stored_permissions)
        if isinstance(stored_permissions, list)
        else ROLE_PERMISSIONS.get(user_role(user), set())
    )
    if "*" not in permissions and permission not in permissions:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your administrator role does not allow this action.",
        )


def require_permission(permission: str):
    def permission_dependency(user: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
        assert_permission(user, permission)
        return user

    return permission_dependency


def token_fingerprint(access_token: str) -> str:
    return hashlib.sha256(access_token.encode("utf-8")).hexdigest()


def revoke_access_token(access_token: str, user_id: str) -> None:
    try:
        claims = jwt.decode(access_token, options={"verify_signature": False})
        expires_at = datetime.fromtimestamp(int(claims["exp"]), timezone.utc)
    except (jwt.PyJWTError, KeyError, TypeError, ValueError, OverflowError):
        expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    get_admin_client().table("revoked_tokens").upsert(
        {
            "token_hash": token_fingerprint(access_token),
            "user_id": user_id,
            "expires_at": expires_at.isoformat(),
        }
    ).execute()


def _token_is_revoked(access_token: str) -> bool:
    rows = (
        get_admin_client()
        .table("revoked_tokens")
        .select("token_hash")
        .eq("token_hash", token_fingerprint(access_token))
        .limit(1)
        .execute()
        .data
        or []
    )
    return bool(rows)


def get_admin_account(user_id: str) -> dict[str, Any] | None:
    try:
        rows = (
            get_admin_client()
            .table("admin_accounts")
            .select("is_active,admin_roles:mc_admin_roles(name,permissions)")
            .eq("user_id", user_id)
            .eq("is_active", True)
            .limit(1)
            .execute()
            .data
            or []
        )
    except Exception as exc:
        logger.error("Administrator account lookup failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Administrator authorization is temporarily unavailable.",
        ) from exc
    return rows[0] if rows else None


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any]:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = credentials.credentials
    try:
        client = get_admin_client()
        response = client.auth.get_user(access_token)
    except RuntimeError as exc:
        logger.error("Supabase authentication configuration is unavailable.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication services are not configured.",
        ) from exc
    except AuthApiError as exc:
        logger.warning("Supabase rejected an administrator bearer token: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Supabase token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except httpx.HTTPError as exc:
        logger.error("Supabase authentication request failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication services are temporarily unavailable.",
        ) from exc

    user = _as_user_mapping(getattr(response, "user", None))
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to resolve authenticated Supabase user.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        if _token_is_revoked(access_token):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="This access token has been revoked.",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Token revocation lookup failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication services are temporarily unavailable.",
        ) from exc

    return user


def get_optional_admin_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any] | None:
    if credentials is None or not credentials.credentials:
        return None
    user = get_current_user(credentials)
    return require_admin(user)


def require_admin(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if not user_has_admin_role(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges are required for this operation.",
        )
    account = get_admin_account(str(user["id"]))
    if account is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is not an active administrator.",
        )
    user["admin_account"] = account
    return user
