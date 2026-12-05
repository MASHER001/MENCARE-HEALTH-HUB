from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, HttpUrl, field_validator

from app.models.common import TimestampedRead


class FacilityBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    facility_type: str | None = Field(default=None, max_length=100)
    image_url: HttpUrl | None = None
    logo_url: HttpUrl | None = None
    location: str | None = Field(default=None, max_length=200)
    address: str | None = Field(default=None, max_length=500)
    phone: str | None = Field(default=None, max_length=40)
    email: EmailStr | None = None
    services: list[str] = Field(default_factory=list, max_length=50)
    opening_hours: str | None = Field(default=None, max_length=1000)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    description: str | None = Field(default=None, max_length=4000)

    @field_validator("name", "facility_type", "location")
    @classmethod
    def trim_required_strings(cls, value):
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("services")
    @classmethod
    def clean_service_names(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values if value.strip()]
        if any(len(value) > 160 for value in cleaned):
            raise ValueError("Service names must be 160 characters or fewer.")
        return cleaned


class FacilityCreate(FacilityBase):
    pass


class FacilityUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    facility_type: str | None = Field(default=None, max_length=100)
    image_url: HttpUrl | None = None
    logo_url: HttpUrl | None = None
    location: str | None = None
    address: str | None = Field(default=None, max_length=500)
    phone: str | None = None
    email: EmailStr | None = None
    services: list[str] | None = Field(default=None, max_length=50)
    opening_hours: str | None = Field(default=None, max_length=1000)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    description: str | None = Field(default=None, max_length=4000)
    is_verified: bool | None = None
    is_published: bool | None = None

    @field_validator("name", "facility_type", "location")
    @classmethod
    def trim_optional_strings(cls, value):
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("services")
    @classmethod
    def clean_optional_service_names(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        cleaned = [value.strip() for value in values if value.strip()]
        if any(len(value) > 160 for value in cleaned):
            raise ValueError("Service names must be 160 characters or fewer.")
        return cleaned


class FacilityRead(FacilityBase, TimestampedRead):
    id: UUID
    is_verified: bool = False
    is_published: bool = False
    is_archived: bool = False
    service_details: list[dict] = Field(default_factory=list)
