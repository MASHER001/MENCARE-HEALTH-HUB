from datetime import datetime, timezone
import re
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, HttpUrl, field_validator


ArticleStatus = Literal["draft", "published", "archived"]
ReviewStatus = Literal["pending_review", "approved", "rejected"]
CampaignStatus = Literal["draft", "published", "archived"]
EnquiryStatus = Literal["new", "in_review", "resolved"]


class ArticleCreate(BaseModel):
    title: str = Field(min_length=3, max_length=250)
    slug: str | None = Field(default=None, max_length=280)
    summary: str = Field(min_length=10, max_length=1200)
    content: str = Field(min_length=20, max_length=50000)
    category: str = Field(min_length=2, max_length=120)
    featured_image_url: HttpUrl | None = None
    sources: list[str] = Field(default_factory=list, max_length=30)
    is_featured: bool = False
    reviewed_at: datetime | None = None
    review_status: ReviewStatus = "pending_review"
    status: ArticleStatus = "draft"

    @field_validator("title", "summary", "content", "category")
    @classmethod
    def trim_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("sources")
    @classmethod
    def clean_sources(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values if value.strip()]
        if any(len(value) > 1000 for value in cleaned):
            raise ValueError("Each source reference must be 1000 characters or fewer.")
        return cleaned

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: str | None) -> str | None:
        if value is not None and not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
            raise ValueError("Slug must contain lowercase letters, digits, and single hyphens.")
        return value

    @field_validator("reviewed_at")
    @classmethod
    def review_date_not_in_future(cls, value: datetime | None) -> datetime | None:
        if value:
            if value.tzinfo is None:
                value = value.replace(tzinfo=timezone.utc)
            if value > datetime.now(timezone.utc):
                raise ValueError("The review date cannot be in the future.")
        return value


class ArticleUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=250)
    slug: str | None = Field(default=None, max_length=280)
    summary: str | None = Field(default=None, min_length=10, max_length=1200)
    content: str | None = Field(default=None, min_length=20, max_length=50000)
    category: str | None = Field(default=None, min_length=2, max_length=120)
    featured_image_url: HttpUrl | None = None
    sources: list[str] | None = Field(default=None, max_length=30)
    is_featured: bool | None = None
    reviewed_at: datetime | None = None
    review_status: ReviewStatus | None = None
    status: ArticleStatus | None = None

    @field_validator("title", "summary", "content", "category")
    @classmethod
    def trim_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("slug")
    @classmethod
    def validate_optional_slug(cls, value: str | None) -> str | None:
        if value is not None and not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
            raise ValueError("Slug must contain lowercase letters, digits, and single hyphens.")
        return value

    @field_validator("reviewed_at")
    @classmethod
    def validate_optional_review_date(cls, value: datetime | None) -> datetime | None:
        return ArticleCreate.review_date_not_in_future(value)

    @field_validator("sources")
    @classmethod
    def validate_optional_sources(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        cleaned = [value.strip() for value in values if value.strip()]
        if any(len(value) > 1000 for value in cleaned):
            raise ValueError("Each source reference must be 1000 characters or fewer.")
        return cleaned


class ArticleRead(BaseModel):
    id: UUID
    title: str
    slug: str
    summary: str
    content: str
    category: str
    featured_image_url: str | None = None
    sources: list[str]
    is_featured: bool
    review_status: ReviewStatus
    reviewed_at: datetime | None = None
    status: ArticleStatus
    published_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class CampaignCreate(BaseModel):
    title: str = Field(min_length=3, max_length=250)
    summary: str = Field(min_length=10, max_length=2000)
    organizer: str | None = Field(default=None, max_length=200)
    location: str | None = Field(default=None, max_length=250)
    image_url: HttpUrl | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    status: CampaignStatus = "draft"

    @field_validator("title", "summary")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value


class CampaignUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=250)
    summary: str | None = Field(default=None, min_length=10, max_length=2000)
    organizer: str | None = Field(default=None, max_length=200)
    location: str | None = Field(default=None, max_length=250)
    image_url: HttpUrl | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    status: CampaignStatus | None = None

    @field_validator("title", "summary")
    @classmethod
    def trim_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value


class CampaignRead(BaseModel):
    id: UUID
    title: str
    summary: str
    organizer: str | None = None
    location: str | None = None
    image_url: str | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    status: CampaignStatus
    created_at: datetime
    updated_at: datetime


class ContactSubmission(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=5000)
    website: str = Field(default="", max_length=500)

    @field_validator("name", "subject", "message")
    @classmethod
    def trim_contact_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("name", "subject", "message")
    @classmethod
    def remove_markup_and_controls(cls, value: str) -> str:
        import re

        value = re.sub(r"<[^>]*>", "", value).strip()
        value = "".join(char for char in value if char in "\n\r\t" or ord(char) >= 32)
        if not value:
            raise ValueError("This field cannot be blank.")
        return value


class ContactStatusUpdate(BaseModel):
    status: EnquiryStatus
    admin_note: str | None = Field(default=None, max_length=2000)


class ContactRead(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    subject: str
    message: str
    status: EnquiryStatus
    admin_note: str | None = None
    submitted_at: datetime
    created_at: datetime
    updated_at: datetime


class SystemSettingUpdate(BaseModel):
    value: dict | list | str | int | float | bool | None

    @field_validator("value")
    @classmethod
    def setting_value_is_not_null(cls, value):
        if value is None:
            raise ValueError("Setting values cannot be null.")
        return value


class AdminInviteRequest(BaseModel):
    email: EmailStr
    role: Literal["administrator", "editor", "reviewer"]


class AdminUpdateRequest(BaseModel):
    role: Literal["administrator", "editor", "reviewer"] | None = None
    is_active: bool | None = None
