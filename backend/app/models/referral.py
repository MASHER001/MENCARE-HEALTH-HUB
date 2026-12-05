from uuid import UUID

from pydantic import BaseModel, Field


class ReferralRequest(BaseModel):
    facility_id: UUID
    service: str = Field(min_length=2, max_length=120)