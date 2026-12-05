from app.models.assessment import AssessmentGuidance, AssessmentRequest
from app.services.guidance_service import provide_guidance


def assess(request: AssessmentRequest) -> AssessmentGuidance:
    return provide_guidance(request)