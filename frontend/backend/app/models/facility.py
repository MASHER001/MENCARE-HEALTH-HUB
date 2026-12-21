from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models.common import TimestampedRead


def _clean_text(value):
    if isinstance(value, str):
        return value.strip()
    return value


class FacilityBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    type: str | None = Field(default=None, max_length=120)
    location: str | None = Field(default=None, max_length=200)
    address: str | None = None
    phone: str | None = Field(default=None, max_length=40)
    email: str | None = Field(default=None, max_length=320)
    services: list[str] = Field(default_factory=list)
    opening_hours: str | None = None
    emergency: bool = False
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    description: str | None = None

    @field_validator("name", "type", "location", "address", "phone", "email", "opening_hours", "description", mode="before")
    @classmethod
    def strip_text(cls, value):
        return _clean_text(value)


class FacilityCreate(FacilityBase):
    pass


class FacilityUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    type: str | None = Field(default=None, max_length=120)
    location: str | None = None
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    services: list[str] | None = None
    opening_hours: str | None = None
    emergency: bool | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    description: str | None = None

    @field_validator("name", "type", "location", "address", "phone", "email", "opening_hours", "description", mode="before")
    @classmethod
    def strip_text(cls, value):
        return _clean_text(value)


class FacilityRead(FacilityBase, TimestampedRead):
    id: UUID
