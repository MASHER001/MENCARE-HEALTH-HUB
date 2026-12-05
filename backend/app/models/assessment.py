from pydantic import BaseModel, Field, field_validator


class AssessmentRequest(BaseModel):
    symptoms: list[str] = Field(min_length=1, max_length=20)
    duration_days: int | None = Field(default=None, ge=0, le=3650)

    @field_validator("symptoms")
    @classmethod
    def validate_symptoms(cls, symptoms: list[str]) -> list[str]:
        cleaned = [symptom.strip() for symptom in symptoms if symptom.strip()]
        if not cleaned:
            raise ValueError("Select at least one symptom.")
        return cleaned


class AssessmentGuidance(BaseModel):
    urgency: str
    message: str
    next_step: str