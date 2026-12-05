from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1200)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        cleaned = "".join(
            character
            for character in value.strip()
            if character in "\n\r\t" or ord(character) >= 32
        )
        if not cleaned:
            raise ValueError("A chat message cannot be blank.")
        return cleaned


class ChatMessageRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=2, max_length=2000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)
    consent_to_external_processing: bool = False

    @field_validator("message")
    @classmethod
    def trim_message(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("A chat message cannot be blank.")
        return value


class ChatSource(BaseModel):
    id: str
    title: str
    url: str | None = None
    publisher: str
    publication_date: date | None = None
    review_date: datetime | None = None
    topic: str
    version: str | None = None


class ChatArticleRecommendation(BaseModel):
    id: UUID
    title: str
    slug: str
    summary: str
    url: str


class ChatFacilityRecommendation(BaseModel):
    id: UUID
    name: str
    location: str | None = None
    matched_services: list[str]
    is_verified: Literal[True] = True
    url: str


class ChatMessageResponse(BaseModel):
    answer: str
    sources: list[ChatSource]
    articles: list[ChatArticleRecommendation]
    facilities: list[ChatFacilityRecommendation]
    disclaimer: str
    urgency: Literal["routine", "urgent"] = "routine"


class ChatFeedbackRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    helpful: bool
    reason: Literal["clear", "useful", "not_relevant", "incorrect", "other"] | None = None
    consent_to_store_feedback: bool = False


class ChatFeedbackResponse(BaseModel):
    recorded: bool
    message: str


class KnowledgeDocumentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=250)
    source_url: HttpUrl
    publisher: str = Field(min_length=2, max_length=200)
    publication_date: date | None = None
    topic: str = Field(min_length=2, max_length=120)
    version: str = Field(min_length=1, max_length=60)
    content: str = Field(min_length=50, max_length=100000)

    @field_validator("title", "publisher", "topic", "version", "content")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("source_url")
    @classmethod
    def require_https_source(cls, value: HttpUrl) -> HttpUrl:
        if value.scheme != "https":
            raise ValueError("Knowledge sources must use HTTPS.")
        return value


class KnowledgeDocumentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=250)
    source_url: HttpUrl | None = None
    publisher: str | None = Field(default=None, min_length=2, max_length=200)
    publication_date: date | None = None
    topic: str | None = Field(default=None, min_length=2, max_length=120)
    version: str | None = Field(default=None, min_length=1, max_length=60)
    content: str | None = Field(default=None, min_length=50, max_length=100000)

    @field_validator("source_url")
    @classmethod
    def require_https_source(cls, value: HttpUrl | None) -> HttpUrl | None:
        if value and value.scheme != "https":
            raise ValueError("Knowledge sources must use HTTPS.")
        return value


class KnowledgeDocumentRead(BaseModel):
    id: UUID
    title: str
    source_url: str
    publisher: str
    publication_date: date | None = None
    reviewed_at: datetime | None = None
    topic: str
    version: str
    status: Literal["draft", "in_review", "approved", "rejected", "archived"]
    content: str
    created_at: datetime
    updated_at: datetime
