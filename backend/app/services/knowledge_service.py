import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse
from uuid import UUID

from fastapi import HTTPException

from app.database.queries import record_admin_audit
from app.database.supabase_client import get_admin_client

APPROVED_SOURCE_HOSTS = (
    "health.go.ke",
    "moh.go.ke",
    "who.int",
    "nhs.uk",
    "cdc.gov",
    "medlineplus.gov",
)
CHUNK_SIZE = 1400
CHUNK_OVERLAP = 180


def _rows(response: Any) -> list[dict[str, Any]]:
    return response.data or []


def _source_is_approved_domain(source_url: str) -> bool:
    hostname = (urlparse(source_url).hostname or "").lower().rstrip(".")
    return any(
        hostname == domain or hostname.endswith(f".{domain}")
        for domain in APPROVED_SOURCE_HOSTS
    )


def _chunk_content(content: str) -> list[str]:
    remaining = re.sub(r"\s+", " ", content).strip()
    chunks: list[str] = []
    while remaining:
        if len(remaining) <= CHUNK_SIZE:
            chunks.append(remaining)
            break
        boundary = remaining.rfind(" ", 0, CHUNK_SIZE + 1)
        if boundary < CHUNK_SIZE // 2:
            boundary = CHUNK_SIZE
        chunks.append(remaining[:boundary].strip())
        remaining = remaining[max(boundary - CHUNK_OVERLAP, 1) :].lstrip()
    return [chunk for chunk in chunks if chunk]


def _replace_chunks(document_id: str, content: str) -> None:
    client = get_admin_client()
    client.table("knowledge_chunks").delete().eq("document_id", document_id).execute()
    chunks = _chunk_content(content)
    for start in range(0, len(chunks), 50):
        batch = [
            {
                "document_id": document_id,
                "ordinal": index,
                "content": chunk,
            }
            for index, chunk in enumerate(chunks[start : start + 50], start=start)
        ]
        client.table("knowledge_chunks").insert(batch).execute()


def list_documents(
    limit: int,
    offset: int,
    query: str | None = None,
    status: str | None = None,
) -> list[dict[str, Any]]:
    request = (
        get_admin_client()
        .table("knowledge_documents")
        .select("*")
        .order("updated_at", desc=True)
    )
    if status:
        request = request.eq("status", status)
    if query:
        safe_term = re.sub(r"[^a-zA-Z0-9\s-]", " ", query).strip()
        if safe_term:
            request = request.or_(
                f"title.ilike.%{safe_term}%,topic.ilike.%{safe_term}%,publisher.ilike.%{safe_term}%"
            )
    return _rows(request.range(offset, offset + limit - 1).execute())


def create_document(data: dict[str, Any], actor_id: str) -> dict[str, Any]:
    record = dict(data)
    record["source_url"] = str(record["source_url"])
    record["created_by"] = actor_id
    record["status"] = "draft"
    response = (
        get_admin_client()
        .table("knowledge_documents")
        .insert(record)
        .select("*")
        .execute()
    )
    rows = _rows(response)
    if not rows:
        raise HTTPException(status_code=500, detail="The knowledge document could not be saved.")
    document = rows[0]
    _replace_chunks(document["id"], document["content"])
    record_admin_audit(actor_id, "knowledge_document.created", "knowledge_document", document["id"])
    return document


def update_document(document_id: str, data: dict[str, Any], actor_id: str) -> dict[str, Any]:
    if any(
        key in data and data[key] is None
        for key in ("title", "source_url", "publisher", "topic", "version", "content")
    ):
        raise HTTPException(status_code=422, detail="Required knowledge document fields cannot be null.")
    client = get_admin_client()
    existing_rows = _rows(
        client.table("knowledge_documents")
        .select("*")
        .eq("id", document_id)
        .limit(1)
        .execute()
    )
    if not existing_rows:
        raise HTTPException(status_code=404, detail="Knowledge document not found.")
    existing = existing_rows[0]
    updated = dict(data)
    if "source_url" in updated:
        updated["source_url"] = str(updated["source_url"])

    knowledge_fields = {
        "title",
        "source_url",
        "publisher",
        "publication_date",
        "topic",
        "version",
        "content",
    }
    content_changed = any(
        key in updated and updated[key] != existing.get(key)
        for key in knowledge_fields
    )
    if content_changed:
        updated.update(
            {
                "status": "draft",
                "reviewed_at": None,
                "reviewed_by": None,
            }
        )

    rows = _rows(
        client.table("knowledge_documents")
        .update(updated)
        .eq("id", document_id)
        .select("*")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Knowledge document not found.")
    if "content" in updated:
        _replace_chunks(document_id, updated["content"])
    record_admin_audit(actor_id, "knowledge_document.updated", "knowledge_document", document_id)
    return rows[0]


def submit_for_review(document_id: str, actor_id: str) -> dict[str, Any]:
    rows = _rows(
        get_admin_client()
        .table("knowledge_documents")
        .update({"status": "in_review"})
        .eq("id", document_id)
        .in_("status", ["draft", "rejected"])
        .select("*")
        .execute()
    )
    if not rows:
        raise HTTPException(
            status_code=409,
            detail="Only draft or rejected knowledge documents can be submitted for review.",
        )
    record_admin_audit(actor_id, "knowledge_document.submitted_for_review", "knowledge_document", document_id)
    return rows[0]


def approve_document(document_id: str, actor_id: str) -> dict[str, Any]:
    client = get_admin_client()
    existing_rows = _rows(
        client.table("knowledge_documents")
        .select("source_url,status")
        .eq("id", document_id)
        .limit(1)
        .execute()
    )
    if not existing_rows:
        raise HTTPException(status_code=404, detail="Knowledge document not found.")
    if existing_rows[0]["status"] != "in_review":
        raise HTTPException(status_code=409, detail="Submit this knowledge document for review first.")
    if not _source_is_approved_domain(existing_rows[0]["source_url"]):
        raise HTTPException(
            status_code=422,
            detail="The source domain is not in the approved clinical-source allowlist.",
        )
    rows = _rows(
        client.table("knowledge_documents")
        .update(
            {
                "status": "approved",
                "reviewed_at": datetime.now(timezone.utc).isoformat(),
                "reviewed_by": actor_id,
            }
        )
        .eq("id", document_id)
        .eq("status", "in_review")
        .select("*")
        .execute()
    )
    if not rows:
        raise HTTPException(
            status_code=409,
            detail="This knowledge document is no longer awaiting review.",
        )
    record_admin_audit(actor_id, "knowledge_document.approved", "knowledge_document", document_id)
    return rows[0]


def reject_document(document_id: str, actor_id: str) -> dict[str, Any]:
    rows = _rows(
        get_admin_client()
        .table("knowledge_documents")
        .update({"status": "rejected", "reviewed_at": None, "reviewed_by": None})
        .eq("id", document_id)
        .eq("status", "in_review")
        .select("*")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=409, detail="Only documents under review can be rejected.")
    record_admin_audit(actor_id, "knowledge_document.rejected", "knowledge_document", document_id)
    return rows[0]


def delete_document(document_id: str, actor_id: str) -> None:
    rows = _rows(
        get_admin_client()
        .table("knowledge_documents")
        .delete()
        .eq("id", document_id)
        .select("id")
        .execute()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Knowledge document not found.")
    record_admin_audit(actor_id, "knowledge_document.deleted", "knowledge_document", document_id)


def search_approved_knowledge(query: str, limit: int = 6) -> list[dict[str, Any]]:
    search_terms = list(dict.fromkeys(re.findall(r"[a-zA-Z]{3,}", query.lower())))[:12]
    query_expression = " | ".join(search_terms)
    if not query_expression:
        return []
    return _rows(
        get_admin_client()
        .rpc(
            "search_approved_knowledge",
            {"query_text": query_expression, "result_limit": limit},
        )
        .execute()
    )


def get_public_source(source_id: str) -> dict[str, Any] | None:
    client = get_admin_client()
    if source_id.startswith("knowledge-"):
        try:
            record_id = str(UUID(source_id[len("knowledge-") :]))
        except ValueError:
            return None
        rows = _rows(
            client.table("knowledge_documents")
            .select("id,title,source_url,publisher,publication_date,reviewed_at,topic,version")
            .eq("id", record_id)
            .eq("status", "approved")
            .limit(1)
            .execute()
        )
        if not rows:
            return None
        row = rows[0]
        return {
            "id": source_id,
            "title": row["title"],
            "url": row["source_url"],
            "publisher": row["publisher"],
            "publication_date": row.get("publication_date"),
            "review_date": row.get("reviewed_at"),
            "topic": row["topic"],
            "version": row.get("version"),
        }
    if source_id.startswith("article-"):
        try:
            record_id = str(UUID(source_id[len("article-") :]))
        except ValueError:
            return None
        rows = _rows(
            client.table("articles")
            .select("id,title,sources,published_at,reviewed_at,categories:mc_categories(name)")
            .eq("id", record_id)
            .eq("status", "published")
            .eq("review_status", "approved")
            .limit(1)
            .execute()
        )
        if not rows:
            return None
        article = rows[0]
        category = article.pop("categories", None) or {}
        return {
            "id": source_id,
            "title": article["title"],
            "url": (article.get("sources") or [None])[0],
            "publisher": "MenCare Health Hub",
            "publication_date": article.get("published_at"),
            "review_date": article.get("reviewed_at"),
            "topic": category.get("name", ""),
            "version": "published article",
        }
    return None
