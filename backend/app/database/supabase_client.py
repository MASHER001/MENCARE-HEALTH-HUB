from supabase import Client, create_client

from app.core.config import settings

TABLE_PREFIX = "mc_"


def _prefixed(name: str) -> str:
    return name if name.startswith(TABLE_PREFIX) else f"{TABLE_PREFIX}{name}"


def _with_prefix(client: Client) -> Client:
    """Route table and RPC names to the mc_ prefixed objects.

    Storage buckets (client.storage.from_) are not affected.
    """
    original_from = client.from_  # does not call client.table, so no recursion
    original_rpc = client.rpc

    def from_(name: str):
        return original_from(_prefixed(name))

    def rpc(fn: str, *args, **kwargs):
        return original_rpc(_prefixed(fn), *args, **kwargs)

    client.from_ = from_
    client.table = from_
    client.rpc = rpc
    return client


def get_public_client() -> Client:
    url = settings.SUPABASE_URL
    anon_key = settings.SUPABASE_ANON_KEY
    if not url or not anon_key:
        raise RuntimeError("Supabase public configuration is missing. Set SUPABASE_URL and SUPABASE_ANON_KEY.")
    return _with_prefix(create_client(url, anon_key))


def get_admin_client() -> Client:
    url = settings.SUPABASE_URL
    service_role_key = settings.SUPABASE_SERVICE_ROLE_KEY
    if not url or not service_role_key:
        raise RuntimeError("Supabase admin configuration is missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.")
    return _with_prefix(create_client(url, service_role_key))


def get_authenticated_client(access_token: str, refresh_token: str) -> Client:
    if not access_token or not refresh_token:
        raise RuntimeError("Both access and refresh tokens are required for an authenticated Supabase client.")
    url = settings.SUPABASE_URL
    anon_key = settings.SUPABASE_ANON_KEY
    if not url or not anon_key:
        raise RuntimeError("Supabase public configuration is missing. Set SUPABASE_URL and SUPABASE_ANON_KEY.")
    client = _with_prefix(create_client(url, anon_key))
    client.auth.set_session(access_token, refresh_token)
    return client