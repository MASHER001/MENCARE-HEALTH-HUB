import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.conditions import get_condition_repository
from tests.conftest import InMemoryContentRepository

BASE = "/api/v1/conditions"


@pytest.fixture
def repo():
    repository = InMemoryContentRepository()
    repository.add(
        name="Prostatitis",
        slug="prostatitis",
        definition="Prostatitis is inflammation of the prostate gland.",
        quick_fact="It is not cancer.",
        overview="There are four types.",
        sections=[{"title": "Possible causes", "items": ["Bacteria"]}],
        when_to_seek_help=["Fever with urinary symptoms."],
        urgent_signs=["Being unable to pass urine."],
        myths=[{"myth": "It is cancer.", "fact": "It is not."}],
        key_facts=["It is common in men under 50."],
        source="NIDDK",
        source_url="https://www.niddk.nih.gov/",
        review_date="2026-09-01",
        category_slug="prostate-health",
        category_name="Prostate Health",
        symptom_slugs=["painful-urination"],
    )
    return repository


@pytest.fixture
def client(repo):
    app.dependency_overrides[get_condition_repository] = lambda: repo
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def payload(**overrides):
    data = {
        "name": "Urinary tract infection",
        "slug": "uti",
        "definition": "A urinary tract infection is an infection in the urinary system.",
        "quick_fact": "UTIs can affect men too.",
        "source": "NHS",
        "review_date": "2026-09-01",
    }
    data.update(overrides)
    return data


def test_list_includes_nested_fields(client):
    response = client.get(BASE)
    assert response.status_code == 200
    body = response.json()
    assert body[0]["slug"] == "prostatitis"
    assert body[0]["quick_fact"] == "It is not cancer."
    assert body[0]["sections"][0]["title"] == "Possible causes"
    assert body[0]["category_slug"] == "prostate-health"
    assert body[0]["symptom_slugs"] == ["painful-urination"]


def test_get_missing_returns_404(client):
    response = client.get(f"{BASE}/00000000-0000-4000-8000-000000000000")
    assert response.status_code == 404


def test_writes_require_admin(client, user_token):
    assert client.post(BASE, json=payload()).status_code == 401
    response = client.post(
        BASE, json=payload(), headers={"Authorization": f"Bearer {user_token}"}
    )
    assert response.status_code == 403


def test_admin_crud_flow(client, repo, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        BASE,
        json=payload(
            sections=[{"title": "Symptoms", "items": ["Burning"]}],
            when_to_seek_help=["Fever."],
        ),
        headers=headers,
    )
    assert created.status_code == 201
    body = created.json()
    assert body["slug"] == "uti"
    assert body["sections"][0]["title"] == "Symptoms"
    assert body["symptom_slugs"] == []

    updated = client.put(
        f"{BASE}/{body['id']}",
        json={"quick_fact": "Updated quick fact", "source_url": None},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["quick_fact"] == "Updated quick fact"
    assert updated.json()["source_url"] is None

    assert client.delete(f"{BASE}/{body['id']}", headers=headers).status_code == 204
    assert body["id"] not in repo.items


def test_validation_rejects_bad_payloads(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    cases = [
        payload(name=""),
        payload(definition="x"),
        payload(source=""),
        payload(source_url="not-a-url"),
        payload(review_date="not-a-date"),
        {key: value for key, value in payload().items() if key != "definition"},
    ]
    for case in cases:
        assert client.post(BASE, json=case, headers=headers).status_code == 422, case
