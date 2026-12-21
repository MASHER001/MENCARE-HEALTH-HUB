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


class ConditionBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=200)
    category_id: UUID | None = None
    definition: str = Field(min_length=2, max_length=5000)
    quick_fact: str | None = Field(default=None, max_length=1000)
    overview: str | None = Field(default=None, max_length=10000)
    sections: list[dict] = Field(default_factory=list)
    when_to_seek_help: list[str] = Field(default_factory=list)
    urgent_signs: list[str] = Field(default_factory=list)
    myths: list[dict] = Field(default_factory=list)
    key_facts: list[str] = Field(default_factory=list)
    source: str = Field(min_length=2, max_length=200)
    source_url: HttpUrl | None = None
    review_date: date

    @field_validator(
        "name", "slug", "definition", "quick_fact", "overview", "source", mode="before"
    )
    @classmethod
    def strip_text(cls, value):
        return _clean_text(value)

    @field_validator("source_url", mode="before")
    @classmethod
    def clean_url(cls, value):
        return _empty_url_to_none(value)


class ConditionCreate(ConditionBase):
    pass


class ConditionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=200)
    category_id: UUID | None = None
    definition: str | None = Field(default=None, min_length=2, max_length=5000)
    quick_fact: str | None = Field(default=None, max_length=1000)
    overview: str | None = Field(default=None, max_length=10000)
    sections: list[dict] | None = None
    when_to_seek_help: list[str] | None = None
    urgent_signs: list[str] | None = None
    myths: list[dict] | None = None
    key_facts: list[str] | None = None
    source: str | None = Field(default=None, min_length=2, max_length=200)
    source_url: HttpUrl | None = None
    review_date: date | None = None

    @field_validator(
        "name", "slug", "definition", "quick_fact", "overview", "source", mode="before"
    )
    @classmethod
    def strip_text(cls, value):
        return _clean_text(value)

    @field_validator("source_url", mode="before")
    @classmethod
    def clean_url(cls, value):
        return _empty_url_to_none(value)


class ConditionRead(ConditionBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime
    category_slug: str | None = None
    category_name: str | None = None
    symptom_slugs: list[str] = Field(default_factory=list)
