from typing import Any, Protocol

from app.database.supabase_client import get_admin_client, get_public_client

TABLE = "conditions"
CATEGORY_TABLE = "categories"
SYMPTOM_TABLE = "symptoms"
LINK_TABLE = "condition_symptoms"


class ConditionRepository(Protocol):
    def list(self) -> list[dict[str, Any]]: ...

    def get(self, condition_id: str) -> dict[str, Any] | None: ...

    def create(self, data: dict[str, Any]) -> dict[str, Any]: ...

    def update(self, condition_id: str, data: dict[str, Any]) -> dict[str, Any] | None: ...

    def delete(self, condition_id: str) -> bool: ...


class SupabaseConditionRepository:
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

        category_names: dict[str, dict[str, Any]] = {}
        category_ids = [row["category_id"] for row in rows if row.get("category_id")]
        if category_ids:
            categories = (
                self.public.table(CATEGORY_TABLE)
                .select("id,name,slug")
                .in_("id", category_ids)
                .execute()
                .data
                or []
            )
            category_names = {category["id"]: category for category in categories}

        symptom_slugs: dict[str, list[str]] = {row["id"]: [] for row in rows}
        condition_ids = [row["id"] for row in rows]
        links = (
            self.public.table(LINK_TABLE)
            .select("condition_id,symptom_id")
            .in_("condition_id", condition_ids)
            .execute()
            .data
            or []
        )
        if links:
            symptom_ids = sorted({link["symptom_id"] for link in links})
            symptoms = (
                self.public.table(SYMPTOM_TABLE)
                .select("id,slug")
                .in_("id", symptom_ids)
                .execute()
                .data
                or []
            )
            slug_by_id = {symptom["id"]: symptom["slug"] for symptom in symptoms}
            for link in links:
                slug = slug_by_id.get(link["symptom_id"])
                if slug:
                    symptom_slugs.setdefault(link["condition_id"], []).append(slug)
            for values in symptom_slugs.values():
                values.sort()

        enriched = []
        for row in rows:
            category = category_names.get(row.get("category_id"))
            enriched.append(
                {
                    **row,
                    "category_slug": category["slug"] if category else None,
                    "category_name": category["name"] if category else None,
                    "symptom_slugs": symptom_slugs.get(row["id"], []),
                }
            )
        return enriched

    def list(self) -> list[dict[str, Any]]:
        rows = (
            self.public.table(TABLE).select("*").order("name").execute().data or []
        )
        return self._enrich(rows)

    def get(self, condition_id: str) -> dict[str, Any] | None:
        rows = (
            self.public.table(TABLE)
            .select("*")
            .eq("id", condition_id)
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
            raise RuntimeError("Supabase did not return the created condition.")
        enriched = self._enrich(rows)
        return enriched[0]

    def update(self, condition_id: str, data: dict[str, Any]) -> dict[str, Any] | None:
        response = (
            self._admin_client_factory()
            .table(TABLE)
            .update(data)
            .eq("id", condition_id)
            .execute()
        )
        rows = response.data or []
        if not rows:
            return None
        return self._enrich(rows)[0]

    def delete(self, condition_id: str) -> bool:
        response = (
            self._admin_client_factory()
            .table(TABLE)
            .delete()
            .eq("id", condition_id)
            .execute()
        )
        return response.data is not None


def get_condition_repository() -> ConditionRepository:
    return SupabaseConditionRepository()
