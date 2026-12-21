from typing import Any, Protocol

from app.database.supabase_client import get_admin_client, get_public_client

TABLE = "symptoms"
CONDITION_TABLE = "conditions"
LINK_TABLE = "condition_symptoms"


class SymptomRepository(Protocol):
    def list(self) -> list[dict[str, Any]]: ...

    def get(self, symptom_id: str) -> dict[str, Any] | None: ...

    def create(self, data: dict[str, Any]) -> dict[str, Any]: ...

    def update(self, symptom_id: str, data: dict[str, Any]) -> dict[str, Any] | None: ...

    def delete(self, symptom_id: str) -> bool: ...


class SupabaseSymptomRepository:
    """Reads with the anon key (RLS SELECT only); writes with the service role key."""

    def __init__(self, public_client=None, admin_client_factory=None):
        self._public_client = public_client
        self._admin_client_factory = admin_client_factory or get_admin_client

    @property
    def public(self):
        return self._public_client or get_public_client()

    def _enrich(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not rows:
            return []

        condition_slugs: dict[str, list[str]] = {row["id"]: [] for row in rows}
        symptom_ids = [row["id"] for row in rows]
        links = (
            self.public.table(LINK_TABLE)
            .select("condition_id,symptom_id")
            .in_("symptom_id", symptom_ids)
            .execute()
            .data
            or []
        )
        if links:
            condition_ids = sorted({link["condition_id"] for link in links})
            conditions = (
                self.public.table(CONDITION_TABLE)
                .select("id,slug")
                .in_("id", condition_ids)
                .execute()
                .data
                or []
            )
            slug_by_id = {condition["id"]: condition["slug"] for condition in conditions}
            for link in links:
                slug = slug_by_id.get(link["condition_id"])
                if slug:
                    condition_slugs.setdefault(link["symptom_id"], []).append(slug)
            for values in condition_slugs.values():
                values.sort()

        return [
            {**row, "condition_slugs": condition_slugs.get(row["id"], [])}
            for row in rows
        ]

    def list(self) -> list[dict[str, Any]]:
        rows = (
            self.public.table(TABLE).select("*").order("name").execute().data or []
        )
        return self._enrich(rows)

    def get(self, symptom_id: str) -> dict[str, Any] | None:
        rows = (
            self.public.table(TABLE)
            .select("*")
            .eq("id", symptom_id)
            .limit(1)
            .execute()
            .data
            or []
        )
        enriched = self._enrich(rows)
        return enriched[0] if enriched else None

    def create(self, data: dict[str, Any]) -> dict[str, Any]:
        response = self._admin_client_factory().table(TABLE).insert(data).execute()
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the created symptom.")
        return self._enrich(rows)[0]

    def update(self, symptom_id: str, data: dict[str, Any]) -> dict[str, Any] | None:
        response = (
            self._admin_client_factory()
            .table(TABLE)
            .update(data)
            .eq("id", symptom_id)
            .execute()
        )
        rows = response.data or []
        if not rows:
            return None
        return self._enrich(rows)[0]

    def delete(self, symptom_id: str) -> bool:
        response = (
            self._admin_client_factory()
            .table(TABLE)
            .delete()
            .eq("id", symptom_id)
            .execute()
        )
        return response.data is not None


def get_symptom_repository() -> SymptomRepository:
    return SupabaseSymptomRepository()
