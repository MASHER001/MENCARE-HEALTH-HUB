import re
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models.common import TimestampedRead

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _clean(value):
    if isinstance(value, str):
        return value.strip()
    return value


def _check_slug(value):
    if value is not None and not SLUG_PATTERN.match(value):
        raise ValueError("Slug must use lowercase letters, numbers, and hyphens.")
    return value


class CategoryBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("name", "slug", "description", mode="before")
    @classmethod
    def strip_text(cls, value):
        return _clean(value)

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value):
        return _check_slug(value)


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    slug: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("name", "slug", "description", mode="before")
    @classmethod
    def strip_text(cls, value):
        return _clean(value)

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value):
        return _check_slug(value)


class CategoryRead(CategoryBase, TimestampedRead):
    id: UUID
