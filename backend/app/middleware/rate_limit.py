from collections import defaultdict, deque
import hashlib
import hmac
from threading import Lock
from time import monotonic

from fastapi import HTTPException, Request, status

from app.core.config import settings
from app.database.supabase_client import get_admin_client

_local_attempts: dict[str, deque[float]] = defaultdict(deque)
_local_lock = Lock()


def enforce_rate_limit(
    request: Request,
    *,
    action: str,
    limit: int,
    window_seconds: int,
) -> None:
    if limit < 1 or window_seconds < 1:
        raise ValueError("Rate limits require a positive limit and window.")

    address = request.client.host if request.client else "unknown"
    if action != "admin-login":
        key = f"{action}:{address}"
        now = monotonic()
        cutoff = now - window_seconds
        with _local_lock:
            timestamps = _local_attempts[key]
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= limit:
                retry_after = max(1, int(window_seconds - (now - timestamps[0])))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please try again later.",
                    headers={"Retry-After": str(retry_after)},
                )
            timestamps.append(now)
            if len(_local_attempts) > 10000:
                stale_keys = [
                    stored_key
                    for stored_key, stored_times in _local_attempts.items()
                    if not stored_times or stored_times[-1] <= cutoff
                ]
                for stale_key in stale_keys:
                    _local_attempts.pop(stale_key, None)
        return

    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Login protection is temporarily unavailable.",
        )

    if not request.client or not address:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Login protection is temporarily unavailable.",
        )

    identity = f"{action}:{address}".encode("utf-8")
    identifier_hash = hmac.new(
        settings.SUPABASE_SERVICE_ROLE_KEY.encode("utf-8"),
        identity,
        hashlib.sha256,
    ).hexdigest()
    result = get_admin_client().rpc(
        "consume_admin_login_rate_limit",
        {
            "p_identifier_hash": identifier_hash,
            "p_limit": limit,
            "p_window_seconds": window_seconds,
        },
    ).execute()

    retry_after = result.data
    if not isinstance(retry_after, int):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Login protection is temporarily unavailable.",
        )
    if retry_after > 0:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please try again later.",
            headers={"Retry-After": str(retry_after)},
        )