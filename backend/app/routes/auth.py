from fastapi import APIRouter, Depends, HTTPException, Request, status
from supabase_auth.errors import AuthApiError
import httpx
from supabase import create_client

from app.core.config import settings
from app.core.security import (
    bearer_scheme,
    get_admin_account,
    require_admin,
    revoke_access_token,
    user_has_admin_role,
)
from app.database.queries import record_admin_audit
from app.middleware.rate_limit import enforce_rate_limit
from app.models.auth import AdminPasswordChangeRequest
from app.schemas.auth import AdminLoginRequest, AdminLoginResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=AdminLoginResponse)
def admin_login(payload: AdminLoginRequest, request: Request) -> AdminLoginResponse:
    enforce_rate_limit(
        request, action="admin-login", limit=5, window_seconds=900
    )
    if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured.",
        )

    client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
    try:
        result = client.auth.sign_in_with_password(
            {"email": str(payload.email), "password": payload.password}
        )
    except AuthApiError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The email or password is invalid.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except (httpx.HTTPError, RuntimeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication services are temporarily unavailable.",
        ) from exc

    user = result.user
    session = result.session
    if user is None or session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication did not return a valid session.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user_has_admin_role(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges are required.",
        )
    admin_account = get_admin_account(str(user.id))
    if admin_account is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is not an active administrator.",
        )
    role = (admin_account.get("admin_roles") or {}).get("name", "")
    record_admin_audit(str(user.id), "auth.login", "administrator", str(user.id))

    return AdminLoginResponse(
        access_token=session.access_token,
        expires_in=session.expires_in,
        email=user.email,
        role=role,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def admin_logout(
    credentials=Depends(bearer_scheme),
    user=Depends(require_admin),
):
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    revoke_access_token(credentials.credentials, str(user["id"]))
    record_admin_audit(str(user["id"]), "auth.logout", "administrator", str(user["id"]))


@router.post("/password", status_code=status.HTTP_204_NO_CONTENT)
def change_admin_password(
    payload: AdminPasswordChangeRequest,
    credentials=Depends(bearer_scheme),
    user=Depends(require_admin),
):
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="A valid administrator session is required.")
    if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
        raise HTTPException(status_code=503, detail="Authentication is not configured.")
    client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
    try:
        session = client.auth.sign_in_with_password(
            {"email": user["email"], "password": payload.current_password}
        )
        if session.user is None or str(session.user.id) != str(user["id"]):
            raise HTTPException(status_code=401, detail="The current password is incorrect.")
        client.auth.update_user({"password": payload.new_password})
    except AuthApiError as exc:
        raise HTTPException(status_code=401, detail="The current password is incorrect.") from exc
    except (httpx.HTTPError, RuntimeError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Authentication services are temporarily unavailable.",
        ) from exc
    revoke_access_token(credentials.credentials, str(user["id"]))
    record_admin_audit(str(user["id"]), "auth.password_changed", "administrator", str(user["id"]))
