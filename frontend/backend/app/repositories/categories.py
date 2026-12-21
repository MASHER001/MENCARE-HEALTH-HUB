from typing import Any, Protocol

from app.database.supabase_client import get_admin_client, get_public_client

TABLE = "categories"


class CategoryRepository(Protocol):
    def list(self) -> list[dict[str, Any]]: ...

    def get(self, category_id: str) -> dict[str, Any] | None: ...

    def create(self, data: dict[str, Any]) -> dict[str, Any]: ...

    def update(self, category_id: str, data: dict[str, Any]) -> dict[str, Any] | None: ...

    def delete(self, category_id: str) -> bool: ...


class SupabaseCategoryRepository:
    """Reads with the anon key (RLS SELECT only); writes with the service role key."""

    def __init__(self, public_client=None, admin_client_factory=None):
        self._public_client = public_client
        self._admin_client_factory = admin_client_factory or get_admin_client

    @property
    def public(self):
        return self._public_client or get_public_client()

    def list(self) -> list[dict[str, Any]]:
        response = self.public.table(TABLE).select("*").order("name").execute()
        return response.data or []

    def get(self, category_id: str) -> dict[str, Any] | None:
        response = (
            self.public.table(TABLE).select("*").eq("id", category_id).limit(1).execute()
        )
        rows = response.data or []
        return rows[0] if rows else None

    def create(self, data: dict[str, Any]) -> dict[str, Any]:
        response = self._admin_client_factory().table(TABLE).insert(data).execute()
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the created category.")
        return rows[0]

    def update(self, category_id: str, data: dict[str, Any]) -> dict[str, Any] | None:
        response = (
            self._admin_client_factory()
            .table(TABLE)
            .update(data)
            .eq("id", category_id)
            .execute()
        )
        rows = response.data or []
        return rows[0] if rows else None

    def delete(self, category_id: str) -> bool:
        response = (
            self._admin_client_factory()
            .table(TABLE)
            .delete()
            .eq("id", category_id)
            .execute()
        )
        return response.data is not None


def get_category_repository() -> CategoryRepository:
    return SupabaseCategoryRepository()
