from functools import lru_cache

from supabase import Client, create_client

from app.core.config import settings


def _require(value: str, name: str) -> str:
    if not value:
        raise RuntimeError(f"Supabase is not configured. Set {name} in the backend environment.")
    return value


@lru_cache(maxsize=1)
def get_public_client() -> Client:
    """Client with the anon key. Uses RLS and can only read public content."""
    url = _require(settings.SUPABASE_URL, "SUPABASE_URL")
    key = _require(settings.SUPABASE_ANON_KEY, "SUPABASE_ANON_KEY")
    return create_client(url, key)


@lru_cache(maxsize=1)
def get_admin_client() -> Client:
    """Client with the service role key. Used for admin writes after token checks."""
    url = _require(settings.SUPABASE_URL, "SUPABASE_URL")
    key = _require(settings.SUPABASE_SERVICE_ROLE_KEY, "SUPABASE_SERVICE_ROLE_KEY")
    return create_client(url, key)


def get_auth_client() -> Client:
    """Anon client used for sign-in. Never uses the service role key."""
    return get_public_client()


def reset_clients() -> None:
    get_public_client.cache_clear()
    get_admin_client.cache_clear()
