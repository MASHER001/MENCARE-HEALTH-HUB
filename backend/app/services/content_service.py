import re
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import HTTPException

from app.database.queries import record_admin_audit
from app.database.supabase_client import get_admin_client, get_public_client

ARTICLE_SELECT = "*,categories:mc_categories(name)"


def _rows(response: Any) -> list[dict[str, Any]]:
    return response.data or []


def _article_view(record: dict[str, Any]) -> dict[str, Any]:
    result = dict(record)
    category = result.pop("categories", None)
    result["category"] = category.get("name", "") if isinstance(category, dict) else ""
    result["featured_image_url"] = result.get("featured_image_url")
    return result


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    if not slug:
        raise HTTPException(status_code=422, detail="A valid article slug could not be generated.")
    return slug[:280].rstrip("-")


def _parse_datetime(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        parsed = value
    elif isinstance(value, str):
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    else:
        return None
    return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed


def _resolve_category(category: str) -> str:
    client = get_admin_client()
    try:
        category_id = str(UUID(category))
    except ValueError:
        response = (
            client.table("categories")
            .select("id")
            .eq("name", category.strip())
            .limit(1)
            .execute()
        )
    else:
        response = (
            client.table("categories")
            .select("id")
            .eq("id", category_id)
            .limit(1)
            .execute()
        )
    rows = _rows(response)
    if not rows:
        raise HTTPException(status_code=422, detail="The selected health category does not exist.")
    return rows[0]["id"]


def _assert_publishable(data: dict[str, Any]) -> None:
    if data.get("status") != "published":
        return
    if data.get("review_status") != "approved":
        raise HTTPException(status_code=409, detail="A clinically reviewed article must be approved before publication.")
    if not data.get("reviewed_at") or not data.get("sources"):
        raise HTTPException(
            status_code=409,
            detail="Add credible references and a clinical review date before publishing.",
        )


def _audit(actor_id: str, action: str, entity_type: str, entity_id: str | None = None) -> None:
    record_admin_audit(actor_id, action, entity_type, entity_id)


def list_articles(
    *,
    limit: int,
    offset: int,
    public_only: bool,
    category: str | None = None,
    query: str | None = None,
    featured_only: bool = False,
) -> list[dict[str, Any]]:
    client = get_public_client() if public_only else get_admin_client()
    base = client.table("articles").select(ARTICLE_SELECT).order("created_at", desc=True)
    if public_only:
        base = base.eq("status", "published").eq("review_status", "approved")
    if category:
        try:
            category_id = str(UUID(category))
        except ValueError:
            category_rows = _rows(
                client.table("categories").select("id").eq("name", category.strip()).limit(1).execute()
            )
            if not category_rows:
                return []
            category_id = category_rows[0]["id"]
        base = base.eq("category_id", category_id)
    if featured_only:
        base = base.eq("is_featured", True)

    if query:
        term = query.strip()
        if not term:
            return []
        found: dict[str, dict[str, Any]] = {}
        for field in ("title", "summary", "content"):
            result = (
                client.table("articles")
                .select(ARTICLE_SELECT)
                .order("created_at", desc=True)
                .ilike(field, f"%{term}%")
            )
            if public_only:
                result = result.eq("status", "published").eq("review_status", "approved")
            if category:
                result = result.eq("category_id", category_id)
            if featured_only:
                result = result.eq("is_featured", True)
            for record in _rows(result.limit(limit + offset).execute()):
                found[record["id"]] = record
        records = sorted(found.values(), key=lambda item: item.get("created_at", ""), reverse=True)
        return [_article_view(row) for row in records[offset : offset + limit]]

    rows = _rows(base.range(offset, offset + limit - 1).execute())
    return [_article_view(row) for row in rows]


def get_article(identifier: str, *, public_only: bool) -> dict[str, Any] | None:
    client = get_public_client() if public_only else get_admin_client()
    query = client.table("articles").select(ARTICLE_SELECT)
    if public_only:
        query = query.eq("status", "published").eq("review_status", "approved")
    try:
        article_id = str(UUID(identifier))
    except ValueError:
        query = query.eq("slug", identifier)
    else:
        query = query.eq("id", article_id)
    rows = _rows(query.limit(1).execute())
    return _article_view(rows[0]) if rows else None


def save_article(data: dict[str, Any], actor_id: str, record_id: str | None = None) -> dict[str, Any]:
    client = get_admin_client()
    values = dict(data)
    if any(
        key in values and values[key] is None
        for key in ("title", "slug", "summary", "content", "status", "review_status", "sources", "is_featured")
    ):
        raise HTTPException(status_code=422, detail="Required article fields cannot be null.")
    if "category" in values:
        category = values.pop("category")
        if not category:
            raise HTTPException(status_code=422, detail="An article health category is required.")
        values["category_id"] = _resolve_category(category)
    if record_id is None and values.get("title") and not values.get("slug"):
        values["slug"] = _slugify(values["title"])
    if values.get("review_status") == "approved":
        values["reviewed_by"] = actor_id
        if values.get("reviewed_at") is None:
            values["reviewed_at"] = datetime.now(timezone.utc).isoformat()

    if record_id is None:
        if values.get("status") == "published":
            values["published_at"] = datetime.now(timezone.utc).isoformat()
        _assert_publishable(values)
        values["author_id"] = actor_id
        response = client.table("articles").insert(values).select(ARTICLE_SELECT).execute()
        action = "article.created"
    else:
        existing_rows = _rows(
            client.table("articles")
            .select("*")
            .eq("id", record_id)
            .limit(1)
            .execute()
        )
        if not existing_rows:
            raise HTTPException(status_code=404, detail="Article not found.")
        existing = existing_rows[0]
        changed_education_fields = {
            "title",
            "summary",
            "content",
            "category_id",
            "sources",
            "featured_image_url",
        }
        content_changed = any(
            key in values and values[key] != existing.get(key)
            for key in changed_education_fields
        )
        if content_changed and values.get("review_status") != "approved":
            values["review_status"] = "pending_review"
            values["reviewed_at"] = None
            values["reviewed_by"] = None
            if values.get("status", existing.get("status")) == "published":
                values["status"] = "draft"
                values["published_at"] = None
        if (
            values.get("review_status") == "rejected"
            and existing.get("status") == "published"
            and "status" not in values
        ):
            values["status"] = "draft"
            values["published_at"] = None
        if values.get("status") == "published" and existing.get("status") != "published":
            values["published_at"] = datetime.now(timezone.utc).isoformat()
        _assert_publishable({**existing, **values})
        response = (
            client.table("articles")
            .update(values)
            .eq("id", record_id)
            .select(ARTICLE_SELECT)
            .execute()
        )
        action = "article.updated"
    rows = _rows(response)
    if not rows:
        if record_id is not None:
            raise HTTPException(status_code=404, detail="Article not found.")
        raise HTTPException(status_code=500, detail="The article could not be saved.")
    _audit(actor_id, action, "article", rows[0]["id"])
    return _article_view(rows[0])


def delete_article(record_id: str, actor_id: str) -> None:
    rows = _rows(
        get_admin_client()
        .table("articles")
        .update({"status": "archived"})
        .eq("id", record_id)
        .select("id")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Article not found.")
    _audit(actor_id, "article.archived", "article", record_id)


def list_campaigns(*, limit: int, offset: int, public_only: bool) -> list[dict[str, Any]]:
    client = get_public_client() if public_only else get_admin_client()
    query = client.table("campaigns").select("*").order("starts_at", desc=False)
    if public_only:
        query = query.eq("status", "published")
    return _rows(query.range(offset, offset + limit - 1).execute())


def get_campaign(campaign_id: str, *, public_only: bool) -> dict[str, Any] | None:
    client = get_public_client() if public_only else get_admin_client()
    query = client.table("campaigns").select("*").eq("id", campaign_id)
    if public_only:
        query = query.eq("status", "published")
    rows = _rows(query.limit(1).execute())
    return rows[0] if rows else None


def save_campaign(data: dict[str, Any], actor_id: str, record_id: str | None = None) -> dict[str, Any]:
    client = get_admin_client()
    values = dict(data)
    if any(key in values and values[key] is None for key in ("title", "summary", "status")):
        raise HTTPException(status_code=422, detail="Required campaign fields cannot be null.")
    if record_id is not None:
        existing_rows = _rows(
            client.table("campaigns")
            .select("starts_at,ends_at")
            .eq("id", record_id)
            .limit(1)
            .execute()
        )
        if not existing_rows:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        effective = {**existing_rows[0], **values}
    else:
        effective = values
    start = _parse_datetime(effective.get("starts_at"))
    end = _parse_datetime(effective.get("ends_at"))
    if start and end and end < start:
        raise HTTPException(status_code=422, detail="Campaign end date must be after its start date.")
    if values.get("status") == "published" and (
        record_id is None or existing_rows[0].get("status") != "published"
    ):
        values["published_at"] = datetime.now(timezone.utc).isoformat()
    if record_id is None:
        values["created_by"] = actor_id
        response = client.table("campaigns").insert(values).select("*").execute()
        action = "campaign.created"
    else:
        response = (
            client.table("campaigns")
            .update(values)
            .eq("id", record_id)
            .select("*")
            .execute()
        )
        action = "campaign.updated"
    rows = _rows(response)
    if not rows:
        if record_id is not None:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        raise HTTPException(status_code=500, detail="The campaign could not be saved.")
    _audit(actor_id, action, "campaign", rows[0]["id"])
    return rows[0]


def delete_campaign(campaign_id: str, actor_id: str) -> None:
    rows = _rows(
        get_admin_client()
        .table("campaigns")
        .update({"status": "archived"})
        .eq("id", campaign_id)
        .select("id")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    _audit(actor_id, "campaign.archived", "campaign", campaign_id)


def submit_contact(data: dict[str, Any]) -> None:
    if data.pop("website", "").strip():
        return
    get_admin_client().table("contact_messages").insert(data).execute()


def list_contact_submissions(limit: int, offset: int) -> list[dict[str, Any]]:
    return _rows(
        get_admin_client()
        .table("contact_messages")
        .select("*")
        .order("submitted_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )


def update_contact_submission(
    record_id: str, data: dict[str, Any], actor_id: str
) -> dict[str, Any]:
    rows = _rows(
        get_admin_client()
        .table("contact_messages")
        .update(data)
        .eq("id", record_id)
        .select("*")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Contact submission not found.")
    _audit(actor_id, "contact_message.updated", "contact_message", record_id)
    return rows[0]


def delete_contact_submission(record_id: str, actor_id: str) -> None:
    rows = _rows(
        get_admin_client()
        .table("contact_messages")
        .delete()
        .eq("id", record_id)
        .select("id")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Contact submission not found.")
    _audit(actor_id, "contact_message.deleted", "contact_message", record_id)


def list_system_settings() -> dict[str, Any]:
    rows = _rows(get_admin_client().table("system_settings").select("key,value").execute())
    return {row["key"]: row["value"] for row in rows}


def update_system_setting(key: str, value: Any, actor_id: str) -> dict[str, Any]:
    rows = _rows(
        get_admin_client()
        .table("system_settings")
        .upsert({"key": key, "value": value, "updated_by": actor_id})
        .select("key,value,updated_at")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=500, detail="The system setting could not be saved.")
    _audit(actor_id, "system_setting.updated", "system_setting", key)
    return rows[0]


def dashboard_summary() -> dict[str, Any]:
    client = get_admin_client()

    def count(table: str, **filters: Any) -> int:
        query = client.table(table).select("id", count="exact", head=True)
        for column, value in filters.items():
            query = query.eq(column, value)
        return int(query.execute().count or 0)

    activities = _rows(
        client.table("audit_logs")
        .select("id,actor_id,action,entity_type,entity_id,created_at")
        .order("created_at", desc=True)
        .limit(10)
        .execute()
    )
    return {
        "published_articles": count("articles", status="published"),
        "facilities": count("facilities", is_archived=False),
        "verified_facilities": count(
            "facilities", is_verified=True, is_archived=False
        ),
        "campaigns": count("campaigns"),
        "published_campaigns": count("campaigns", status="published"),
        "unread_enquiries": count("contact_messages", status="new"),
        "recent_activity": activities,
    }
