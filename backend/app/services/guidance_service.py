from app.models.assessment import AssessmentGuidance, AssessmentRequest

URGENT_TERMS = (
    "unable to urinate",
    "cannot urinate",
    "blood in urine",
    "severe pain",
    "fever",
)


def provide_guidance(request: AssessmentRequest) -> AssessmentGuidance:
    selected = [value.strip().lower() for value in request.symptoms if value.strip()]
    urgent = any(term in symptom for symptom in selected for term in URGENT_TERMS)

    if urgent:
        return AssessmentGuidance(
            urgency="urgent",
            message="Some symptoms you selected can require prompt medical attention. This check-in cannot assess the cause.",
            next_step="Please contact a qualified healthcare professional promptly. Seek emergency care for severe symptoms or inability to urinate.",
        )

    return AssessmentGuidance(
        urgency="routine",
        message="This check-in does not diagnose or estimate risk. Symptoms can have many causes.",
        next_step="If symptoms are persistent, worsening, or concerning, arrange an assessment with a qualified healthcare professional.",
    )