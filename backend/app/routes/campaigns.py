from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import assert_permission, get_optional_admin_user, require_permission
from app.schemas.content import CampaignCreate, CampaignRead, CampaignUpdate
from app.services import content_service

router = APIRouter(prefix="/campaigns", tags=["Awareness Campaigns"])


@router.get("", response_model=list[CampaignRead])
def list_campaigns(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    admin=Depends(get_optional_admin_user),
):
    if admin is not None:
        assert_permission(admin, "campaigns:read")
    return content_service.list_campaigns(
        limit=limit, offset=offset, public_only=admin is None
    )


@router.get("/{campaign_id}", response_model=CampaignRead)
def get_campaign(campaign_id: UUID, admin=Depends(get_optional_admin_user)):
    if admin is not None:
        assert_permission(admin, "campaigns:read")
    campaign = content_service.get_campaign(
        str(campaign_id), public_only=admin is None
    )
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return campaign


@router.post(
    "",
    response_model=CampaignRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("campaigns:write"))],
)
def create_campaign(
    payload: CampaignCreate,
    user=Depends(require_permission("campaigns:write")),
):
    return content_service.save_campaign(payload.model_dump(mode="json"), str(user["id"]))


@router.put("/{campaign_id}", response_model=CampaignRead)
def update_campaign(
    campaign_id: UUID,
    payload: CampaignUpdate,
    user=Depends(require_permission("campaigns:write")),
):
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=400, detail="No fields were provided for update.")
    return content_service.save_campaign(data, str(user["id"]), str(campaign_id))


@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_campaign(
    campaign_id: UUID,
    user=Depends(require_permission("campaigns:write")),
):
    content_service.delete_campaign(str(campaign_id), str(user["id"]))
