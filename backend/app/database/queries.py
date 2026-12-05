from typing import Any

from app.database.supabase_client import get_admin_client, get_public_client


def list_rows(
    table: str,
    limit: int,
    order_by: str = "created_at",
    offset: int = 0,
) -> list[dict[str, Any]]:
    response = (
        get_public_client()
        .table(table)
        .select("*")
        .order(order_by, desc=order_by == "created_at")
        .range(offset, offset + limit - 1)
        .execute()
    )
    return response.data or []


def get_row(table: str, column: str, value: str) -> dict[str, Any] | None:
    response = (
        get_public_client()
        .table(table)
        .select("*")
        .eq(column, value)
        .limit(1)
        .execute()
    )
    rows = response.data or []
    return rows[0] if rows else None


def create_row(table: str, data: dict[str, Any]) -> dict[str, Any]:
    response = get_admin_client().table(table).insert(data).select("*").execute()
    rows = response.data or []
    if not rows:
        raise RuntimeError(f"Database did not return the created {table} record.")
    return rows[0]


def update_row(table: str, record_id: str, data: dict[str, Any]) -> dict[str, Any] | None:
    response = (
        get_admin_client()
        .table(table)
        .update(data)
        .eq("id", record_id)
        .select("*")
        .execute()
    )
    rows = response.data or []
    return rows[0] if rows else None


def delete_row(table: str, record_id: str) -> bool:
    response = (
        get_admin_client()
        .table(table)
        .delete()
        .eq("id", record_id)
        .select("id")
        .execute()
    )
    return bool(response.data)


def record_admin_audit(
    actor_id: str,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    metadata: dict[str, Any] | None = None,
) -> None:
    get_admin_client().table("audit_logs").insert(
        {
            "actor_id": actor_id,
            "action": action,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "metadata": metadata or {},
        }
    ).execute()