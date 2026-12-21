from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


def _clean_text(value):
    if isinstance(value, str):
        return value.strip()
    return value


def _empty_url_to_none(value):
    if value is None:
        return None
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


class MythFactBase(BaseModel):
    myth: str = Field(min_length=2, max_length=2000)
    fact: str = Field(min_length=2, max_length=5000)
    explanation: str | None = Field(default=None, max_length=5000)
    category: str = Field(default="General", min_length=2, max_length=120)
    source: str = Field(min_length=2, max_length=200)
    source_url: HttpUrl | None = None
    review_date: date = Field(default_factory=date.today)

    @field_validator("myth", "fact", "explanation", "category", "source", mode="before")
    @classmethod
    def strip_text(cls, value):
        return _clean_text(value)

    @field_validator("source_url", mode="before")
    @classmethod
    def clean_url(cls, value):
        return _empty_url_to_none(value)


class MythFactCreate(MythFactBase):
    pass


class MythFactUpdate(BaseModel):
    myth: str | None = Field(default=None, min_length=2, max_length=2000)
    fact: str | None = Field(default=None, min_length=2, max_length=5000)
    explanation: str | None = Field(default=None, max_length=5000)
    category: str | None = Field(default=None, min_length=2, max_length=120)
    source: str | None = Field(default=None, min_length=2, max_length=200)
    source_url: HttpUrl | None = None
    review_date: date | None = None

    @field_validator("myth", "fact", "explanation", "category", "source", mode="before")
    @classmethod
    def strip_text(cls, value):
        return _clean_text(value)

    @field_validator("source_url", mode="before")
    @classmethod
    def clean_url(cls, value):
        return _empty_url_to_none(value)


class MythFactRead(MythFactBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime
