from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import (
    assert_permission,
    get_optional_admin_user,
    require_admin,
    require_permission,
)
from app.database.queries import create_row, record_admin_audit, update_row
from app.database.supabase_client import get_admin_client, get_public_client
from app.schemas.facility import FacilityCreate, FacilityRead, FacilityUpdate
from app.schemas.facility_service import (
    FacilityServiceCreate,
    FacilityServiceRead,
    FacilityServiceUpdate,
)

router = APIRouter(prefix="/facilities", tags=["Healthcare Facilities"])


def _facility_view(row: dict[str, Any], *, public_only: bool = False) -> dict[str, Any]:
    result = dict(row)
    services = result.pop("facility_services", None) or []
    if public_only:
        services = [service for service in services if service.get("is_verified") is True]
        result["services"] = [service["name"] for service in services]
    result["service_details"] = services
    if not result.get("services") and services:
        result["services"] = [service["name"] for service in services]
    return result


@router.get("", response_model=list[FacilityRead])
def list_facilities(
    limit: int = Query(50, ge=1, le=200),
    service: str | None = Query(default=None, min_length=2, max_length=120),
    q: str | None = Query(default=None, min_length=1, max_length=120),
    location: str | None = Query(default=None, max_length=200),
    facility_type: str | None = Query(default=None, max_length=100),
    offset: int = Query(default=0, ge=0),
    admin=Depends(get_optional_admin_user),
) -> list[dict[str, Any]]:
    if admin is not None:
        assert_permission(admin, "facilities:read")
    client = get_admin_client() if admin is not None else get_public_client()

    def base_query():
        facility_fields = (
            "*"
            if admin is not None
            else (
                "id,name,facility_type,image_url,logo_url,location,address,phone,email,"
                "opening_hours,latitude,longitude,description,is_verified,is_published,"
                "is_archived,created_at,updated_at"
            )
        )
        query = (
            client.table("facilities")
            .select(f"{facility_fields},facility_services:mc_facility_services(name,description,is_verified)")
            .order("name")
        )
        if admin is None:
            query = query.eq("is_published", True)
        return query.eq("is_archived", False)

    def apply_filters(query):
        if location:
            query = query.ilike("location", f"%{location.strip()}%")
        if facility_type:
            query = query.eq("facility_type", facility_type)
        return query

    if service:
        services_query = (
            client.table("facility_services")
            .select("facility_id")
            .ilike("name", f"%{service.strip()}%")
        )
        if admin is None:
            services_query = services_query.eq("is_verified", True)
        service_ids = {
            row["facility_id"]
            for row in (services_query.limit(500).execute().data or [])
        }
        found: dict[str, dict[str, Any]] = {}
        if service_ids:
            normalized = apply_filters(base_query().in_("id", list(service_ids)))
            for row in (normalized.limit(limit + offset).execute().data or []):
                found[row["id"]] = row
        if admin is not None:
            legacy = apply_filters(base_query().contains("services", [service]))
            for row in (legacy.limit(limit + offset).execute().data or []):
                found[row["id"]] = row
        rows = sorted(found.values(), key=lambda record: record.get("name", "").lower())
        if q:
            term = q.strip().lower()
            rows = [
                row
                for row in rows
                if term in str(row.get("name") or "").lower()
                or term in str(row.get("location") or "").lower()
            ]
        return [
            _facility_view(row, public_only=admin is None)
            for row in rows[offset : offset + limit]
        ]

    found = {}
    fields = ("name", "location") if q else (None,)
    for field in fields:
        query = apply_filters(base_query())
        if q and field:
            query = query.ilike(field, f"%{q.strip()}%")
        for row in (query.limit(limit + offset).execute().data or []):
            found[row["id"]] = row
    rows = sorted(found.values(), key=lambda record: record.get("name", "").lower())
    return [
        _facility_view(row, public_only=admin is None)
        for row in rows[offset : offset + limit]
    ]


@router.get("/{facility_id}", response_model=FacilityRead)
def get_facility(
    facility_id: UUID,
    admin=Depends(get_optional_admin_user),
) -> dict[str, Any]:
    if admin is not None:
        assert_permission(admin, "facilities:read")
    client = get_admin_client() if admin is not None else get_public_client()
    facility_fields = (
        "*"
        if admin is not None
        else (
            "id,name,facility_type,image_url,logo_url,location,address,phone,email,"
            "opening_hours,latitude,longitude,description,is_verified,is_published,"
            "is_archived,created_at,updated_at"
        )
    )
    query = client.table("facilities").select(
        f"{facility_fields},facility_services:mc_facility_services(name,description,is_verified)"
    ).eq("id", str(facility_id))
    if admin is None:
        query = query.eq("is_published", True).eq("is_archived", False)
    else:
        query = query.eq("is_archived", False)
    rows = query.limit(1).execute().data or []
    facility = rows[0] if rows else None
    if facility is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Healthcare facility not found.")
    return _facility_view(facility, public_only=admin is None)


@router.post("", response_model=FacilityRead, status_code=status.HTTP_201_CREATED)
def create_facility(
    payload: FacilityCreate,
    user=Depends(require_permission("facilities:write")),
) -> dict[str, Any]:
    record = create_row("facilities", payload.model_dump(mode="json"))
    record_admin_audit(str(user["id"]), "facility.created", "facility", str(record["id"]))
    return record


@router.put("/{facility_id}", response_model=FacilityRead)
def update_facility(
    facility_id: UUID,
    payload: FacilityUpdate,
    user=Depends(require_admin),
) -> dict[str, Any]:
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
    if any(
        key in data and data[key] is None
        for key in ("name", "services", "is_verified", "is_published")
    ):
        raise HTTPException(status_code=422, detail="Required facility fields cannot be null.")
    verification_requested = "is_verified" in data
    publication_requested = "is_published" in data
    if verification_requested:
        assert_permission(user, "facilities:verify")
    if publication_requested:
        assert_permission(user, "facilities:publish")

    current_rows = (
        get_admin_client()
        .table("facilities")
        .select("*")
        .eq("id", str(facility_id))
        .eq("is_archived", False)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not current_rows:
        raise HTTPException(status_code=404, detail="Healthcare facility not found.")
    current = current_rows[0]
    verified_fields = {
        "name",
        "facility_type",
        "image_url",
        "logo_url",
        "location",
        "address",
        "phone",
        "email",
        "services",
        "opening_hours",
        "latitude",
        "longitude",
        "description",
    }
    information_changed = any(
        key in data and data[key] != current.get(key)
        for key in verified_fields
    )
    if (
        information_changed
        and current.get("is_verified")
        and data.get("is_verified") is not True
    ):
        data["is_verified"] = False
        if current.get("is_published") and data.get("is_published") is not True:
            data["is_published"] = False

    if data.get("is_published") is True:
        if not data.get("is_verified", current["is_verified"]):
            raise HTTPException(
                status_code=409,
                detail="A facility must be verified before it can be published.",
            )
    facility = update_row("facilities", str(facility_id), data)
    if facility is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Healthcare facility not found.")
    record_admin_audit(str(user["id"]), "facility.updated", "facility", str(facility_id))
    return facility


@router.delete("/{facility_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_facility(
    facility_id: UUID,
    user=Depends(require_permission("facilities:write")),
) -> Response:
    facility = update_row(
        "facilities",
        str(facility_id),
        {"is_published": False, "is_archived": True},
    )
    if not facility:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Healthcare facility not found.")
    record_admin_audit(str(user["id"]), "facility.deleted", "facility", str(facility_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{facility_id}/services",
    response_model=list[FacilityServiceRead],
)
def list_facility_services(
    facility_id: UUID,
    admin=Depends(get_optional_admin_user),
):
    if admin is not None:
        assert_permission(admin, "facilities:read")
    client = get_admin_client() if admin is not None else get_public_client()
    if admin is None:
        facility = (
            client.table("facilities")
            .select("id")
            .eq("id", str(facility_id))
            .eq("is_published", True)
            .limit(1)
            .execute()
            .data
            or []
        )
        if not facility:
            raise HTTPException(status_code=404, detail="Healthcare facility not found.")
    query = (
        client.table("facility_services")
        .select("*")
        .eq("facility_id", str(facility_id))
        .order("name")
    )
    if admin is None:
        query = query.eq("is_verified", True)
    return query.execute().data or []


@router.post(
    "/{facility_id}/services",
    response_model=FacilityServiceRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("facilities:write"))],
)
def create_facility_service(
    facility_id: UUID,
    payload: FacilityServiceCreate,
    user=Depends(require_permission("facilities:write")),
):
    facility = (
        get_admin_client()
        .table("facilities")
        .select("id")
        .eq("id", str(facility_id))
        .eq("is_archived", False)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not facility:
        raise HTTPException(status_code=404, detail="Healthcare facility not found.")
    response = (
        get_admin_client()
        .table("facility_services")
        .insert({**payload.model_dump(), "facility_id": str(facility_id)})
        .select("*")
        .execute()
    )
    rows = response.data or []
    if not rows:
        raise HTTPException(status_code=500, detail="The facility service could not be saved.")
    record_admin_audit(str(user["id"]), "facility_service.created", "facility_service", rows[0]["id"])
    return rows[0]


@router.patch(
    "/{facility_id}/services/{service_id}",
    response_model=FacilityServiceRead,
)
def update_facility_service(
    facility_id: UUID,
    service_id: UUID,
    payload: FacilityServiceUpdate,
    user=Depends(require_admin),
):
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=400, detail="No fields were provided for update.")
    if any(data.get(key, True) is None for key in ("name", "is_verified")):
        raise HTTPException(status_code=422, detail="Required service fields cannot be null.")
    if "is_verified" in data:
        assert_permission(user, "facilities:verify")
    current_rows = (
        get_admin_client()
        .table("facility_services")
        .select("*")
        .eq("facility_id", str(facility_id))
        .eq("id", str(service_id))
        .limit(1)
        .execute()
        .data
        or []
    )
    if not current_rows:
        raise HTTPException(status_code=404, detail="Facility service not found.")
    current = current_rows[0]
    changed_service_information = any(
        key in data and data[key] != current.get(key)
        for key in ("name", "description")
    )
    if (
        changed_service_information
        and current.get("is_verified")
        and data.get("is_verified") is not True
    ):
        data["is_verified"] = False
    response = (
        get_admin_client()
        .table("facility_services")
        .update(data)
        .eq("facility_id", str(facility_id))
        .eq("id", str(service_id))
        .select("*")
        .execute()
    )
    rows = response.data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Facility service not found.")
    record_admin_audit(str(user["id"]), "facility_service.updated", "facility_service", str(service_id))
    return rows[0]


@router.delete(
    "/{facility_id}/services/{service_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_facility_service(
    facility_id: UUID,
    service_id: UUID,
    user=Depends(require_permission("facilities:write")),
):
    response = (
        get_admin_client()
        .table("facility_services")
        .delete()
        .eq("facility_id", str(facility_id))
        .eq("id", str(service_id))
        .select("id")
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=404, detail="Facility service not found.")
    record_admin_audit(str(user["id"]), "facility_service.deleted", "facility_service", str(service_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)