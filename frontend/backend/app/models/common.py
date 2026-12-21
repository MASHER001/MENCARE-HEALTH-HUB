from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TimestampedRead(BaseModel):
    """Shared read fields for tables with created_at and updated_at columns."""

    model_config = ConfigDict(from_attributes=True)

    created_at: datetime
    updated_at: datetime
