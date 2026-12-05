from typing import Any

from app.database.supabase_client import get_public_client


def _search_table(
    db: Any,
    table: str,
    fields: tuple[str, ...],
    selected: str,
    pattern: str,
    limit: int,
    *,
    published_articles: bool = False,
) -> list[dict[str, Any]]:
    found: dict[str, dict[str, Any]] = {}
    for field in fields:
        query = db.table(table).select(selected).ilike(field, pattern)
        if published_articles:
            query = query.eq("status", "published").eq("review_status", "approved")
        for record in (query.limit(limit).execute().data or []):
            found[record["id"]] = record
    return list(found.values())[:limit]


def global_search(query: str, limit: int = 10) -> dict[str, list[dict[str, Any]]]:
    query_text = (query or "").strip()
    empty = {
        "articles": [],
        "conditions": [],
        "symptoms": [],
        "facilities": [],
        "health_facts": [],
        "myth_facts": [],
    }
    if not query_text:
        return empty

    pattern = f"%{query_text}%"
    db = get_public_client()
    facilities = _search_table(
        db,
        "facilities",
        ("name", "location"),
        "id,name,location,is_verified",
        pattern,
        limit,
    )
    matching_services = (
        db.table("facility_services")
        .select("name,facilities:mc_facilities(id,name,location,is_verified)")
        .eq("is_verified", True)
        .ilike("name", pattern)
        .limit(limit)
        .execute()
        .data
        or []
    )
    facility_by_id = {record["id"]: record for record in facilities}
    for service in matching_services:
        facility = service.get("facilities")
        if not isinstance(facility, dict) or not facility.get("is_verified"):
            continue
        record = facility_by_id.setdefault(
            facility["id"],
            {
                "id": facility["id"],
                "name": facility["name"],
                "location": facility.get("location"),
                "is_verified": facility["is_verified"],
            },
        )
        record.setdefault("services", []).append(service["name"])

    results = {
        "articles": _search_table(
            db,
            "articles",
            ("title", "summary", "content"),
            "id,title,slug,summary,category_id,featured_image_url",
            pattern,
            limit,
            published_articles=True,
        ),
        "conditions": _search_table(
            db,
            "conditions",
            ("name", "definition", "quick_fact"),
            "id,name,slug,definition,category_id",
            pattern,
            limit,
        ),
        "symptoms": _search_table(
            db,
            "symptoms",
            ("name", "description"),
            "id,name,description",
            pattern,
            limit,
        ),
        "facilities": list(facility_by_id.values())[:limit],
        "health_facts": _search_table(
            db,
            "health_facts",
            ("title", "content"),
            "id,title,content",
            pattern,
            limit,
        ),
        "myth_facts": _search_table(
            db,
            "myth_facts",
            ("myth", "fact", "explanation"),
            "id,myth,fact,explanation,category_id",
            pattern,
            limit,
        ),
    }
    return results
