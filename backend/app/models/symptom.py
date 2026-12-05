from uuid import UUID

from pydantic import BaseModel, Field

from app.models.common import TimestampedRead


class SymptomBase(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=2)


class SymptomCreate(SymptomBase):
    pass


class SymptomUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, min_length=2)


class SymptomRead(SymptomBase, TimestampedRead):
    id: UUID