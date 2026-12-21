from typing import Any

from app.database.supabase_client import get_public_client


def _search_table(client, table: str, columns: str, filters: str, limit: int) -> list[dict[str, Any]]:
    return (
        client.table(table)
        .select(columns)
        .or_(filters)
        .limit(limit)
        .execute()
        .data
        or []
    )


def global_search(query: str, limit: int = 10) -> dict[str, list[dict[str, Any]]]:
    """Search public content. Returns grouped rows keyed by content type."""
    cleaned = query.strip()
    if not cleaned:
        return {
            "conditions": [],
            "symptoms": [],
            "health_facts": [],
            "myth_facts": [],
            "facilities": [],
        }

    db = get_public_client()
    safe = cleaned.replace(",", " ").replace("(", " ").replace(")", " ")
    pattern = f"%{safe}%"

    conditions_filters = f"name.ilike.{pattern},definition.ilike.{pattern},quick_fact.ilike.{pattern}"
    symptoms_filters = f"name.ilike.{pattern},description.ilike.{pattern}"
    facts_filters = f"title.ilike.{pattern},description.ilike.{pattern}"
    myths_filters = f"myth.ilike.{pattern},fact.ilike.{pattern},explanation.ilike.{pattern}"
    facilities_filters = f"name.ilike.{pattern},location.ilike.{pattern},description.ilike.{pattern}"

    try:
        return {
            "conditions": _search_table(
                db,
                "conditions",
                "id,name,slug,definition,quick_fact,category_id",
                conditions_filters,
                limit,
            ),
            "symptoms": _search_table(
                db,
                "symptoms",
                "id,name,slug,description",
                symptoms_filters,
                limit,
            ),
            "health_facts": _search_table(
                db,
                "health_facts",
                "id,title,description,category,source,source_url,review_date",
                facts_filters,
                limit,
            ),
            "myth_facts": _search_table(
                db,
                "myth_facts",
                "id,myth,fact,explanation,category,source,source_url,review_date",
                myths_filters,
                limit,
            ),
            "facilities": _search_table(
                db,
                "facilities",
                "id,name,type,location,address,description,services",
                facilities_filters,
                limit,
            ),
        }
    except Exception as exc:  # supabase/postgrest raises its own error types
        raise RuntimeError(f"Search is unavailable: {exc}") from exc
