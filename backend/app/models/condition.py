from uuid import UUID

from pydantic import BaseModel, Field

from app.models.common import TimestampedRead


class ConditionBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=200, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    definition: str = Field(min_length=2)
    quick_fact: str | None = None
    causes: str | None = None
    symptoms: list[str] | None = None
    risk_factors: str | None = None
    diagnosis: str | None = None
    treatment: str | None = None
    prevention: str | None = None
    when_to_seek_help: str | None = None
    category_id: UUID | None = None


class ConditionCreate(ConditionBase):
    pass


class ConditionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=200, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    definition: str | None = Field(default=None, min_length=2)
    quick_fact: str | None = None
    causes: str | None = None
    symptoms: list[str] | None = None
    risk_factors: str | None = None
    diagnosis: str | None = None
    treatment: str | None = None
    prevention: str | None = None
    when_to_seek_help: str | None = None
    category_id: UUID | None = None


class ConditionRead(ConditionBase, TimestampedRead):
    id: UUID