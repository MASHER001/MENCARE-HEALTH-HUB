from uuid import UUID

from pydantic import BaseModel, Field

from app.models.common import TimestampedRead


class FacilityServiceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=2000)


class FacilityServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    is_verified: bool | None = None


class FacilityServiceRead(TimestampedRead):
    id: UUID
    facility_id: UUID
    name: str
    description: str | None = None
    is_verified: bool
