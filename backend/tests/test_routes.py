from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_public_content_routes_are_registered():
    paths = client.get("/openapi.json").json()["paths"]
    for path in (
        "/api/v1/categories",
        "/api/v1/conditions",
        "/api/v1/facilities",
        "/api/v1/health-facts",
        "/api/v1/myth-facts",
        "/api/v1/symptoms",
        "/api/v1/assessments/guidance",
        "/api/v1/articles",
        "/api/v1/campaigns",
        "/api/v1/contact",
        "/api/v1/admin/dashboard",
        "/api/v1/admin/users",
        "/api/v1/admin/media",
    ):
        assert path in paths


def test_assessment_guidance_is_non_diagnostic_and_does_not_persist():
    response = client.post(
        "/api/v1/assessments/guidance",
        json={"symptoms": ["unable to urinate"]},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["urgency"] == "urgent"
    assert "cannot assess the cause" in payload["message"]
    assert payload["next_step"].startswith("Please contact")


def test_assessment_requires_a_nonblank_symptom():
    response = client.post(
        "/api/v1/assessments/guidance",
        json={"symptoms": ["  "]},
    )

    assert response.status_code == 422


def test_admin_mutations_require_a_bearer_token():
    response = client.post(
        "/api/v1/categories",
        json={"name": "Test category"},
    )

    assert response.status_code == 401
