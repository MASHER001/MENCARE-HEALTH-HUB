from fastapi import APIRouter, Request

from app.middleware.rate_limit import enforce_rate_limit
from app.models.assessment import AssessmentGuidance, AssessmentRequest
from app.services.assessment_service import assess

router = APIRouter(prefix="/assessments", tags=["Assessments"])


@router.post("/guidance", response_model=AssessmentGuidance)
def get_assessment_guidance(payload: AssessmentRequest, request: Request) -> AssessmentGuidance:
    """Return non-diagnostic guidance without saving symptom selections."""
    enforce_rate_limit(
        request, action="health-checkin", limit=30, window_seconds=3600
    )
    return assess(payload)
