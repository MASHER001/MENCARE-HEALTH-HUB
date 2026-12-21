from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import decode_supabase_token, is_admin_claims
from app.database.supabase_client import get_auth_client

router = APIRouter(prefix="/admin", tags=["Admin"])


class AdminLoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=200)


class AdminUserRead(BaseModel):
    id: str
    email: str


class AdminLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AdminUserRead


@router.post("/login", response_model=AdminLoginResponse, summary="Sign in as an administrator")
def admin_login(payload: AdminLoginRequest):
    try:
        auth_response = get_auth_client().auth.sign_in_with_password(
            {"email": payload.email.strip(), "password": payload.password}
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        ) from exc

    session = getattr(auth_response, "session", None)
    user = getattr(auth_response, "user", None)
    if session is None or user is None or not session.access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    claims = decode_supabase_token(session.access_token)
    if not is_admin_claims(claims):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account does not have admin access.",
        )

    return AdminLoginResponse(
        access_token=session.access_token,
        user=AdminUserRead(id=str(user.id), email=user.email or ""),
    )
