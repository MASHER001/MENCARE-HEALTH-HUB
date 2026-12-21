import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.symptoms import get_symptom_repository
from tests.conftest import InMemoryContentRepository

BASE = "/api/v1/symptoms"


@pytest.fixture
def repo():
    repository = InMemoryContentRepository()
    repository.add(
        name="Painful urination",
        slug="painful-urination",
        description="A burning feeling while passing urine.",
        possible_causes=["Urinary tract infection", "Urethritis"],
        when_to_seek_help=["It lasts more than a day."],
        source="NHS",
        source_url="https://www.nhs.uk/",
        review_date="2026-09-01",
        condition_slugs=["uti", "urethritis"],
    )
    return repository


@pytest.fixture
def client(repo):
    app.dependency_overrides[get_symptom_repository] = lambda: repo
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def payload(**overrides):
    data = {
        "name": "Fever",
        "slug": "fever",
        "description": "A body temperature above the normal range.",
        "possible_causes": ["Infection"],
        "source": "NHS",
        "review_date": "2026-09-01",
    }
    data.update(overrides)
    return data


def test_list_and_get_are_public(client):
    response = client.get(BASE)
    assert response.status_code == 200
    body = response.json()
    assert body[0]["slug"] == "painful-urination"
    assert body[0]["condition_slugs"] == ["uti", "urethritis"]

    single = client.get(f"{BASE}/{body[0]['id']}")
    assert single.status_code == 200
    assert single.json()["name"] == "Painful urination"


def test_get_missing_returns_404(client):
    assert client.get(f"{BASE}/00000000-0000-4000-8000-000000000000").status_code == 404


def test_writes_require_admin(client, user_token):
    assert client.post(BASE, json=payload()).status_code == 401
    response = client.post(
        BASE, json=payload(), headers={"Authorization": f"Bearer {user_token}"}
    )
    assert response.status_code == 403


def test_admin_crud_flow(client, repo, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(BASE, json=payload(), headers=headers)
    assert created.status_code == 201
    item_id = created.json()["id"]
    assert created.json()["condition_slugs"] == []

    updated = client.put(
        f"{BASE}/{item_id}", json={"description": "A high body temperature."}, headers=headers
    )
    assert updated.status_code == 200
    assert updated.json()["description"] == "A high body temperature."

    assert client.delete(f"{BASE}/{item_id}", headers=headers).status_code == 204
    assert item_id not in repo.items


def test_validation_rejects_bad_payloads(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    for case in (
        payload(name=""),
        payload(slug=""),
        payload(source=""),
        payload(source_url="bad"),
        {key: value for key, value in payload().items() if key != "source"},
    ):
        assert client.post(BASE, json=case, headers=headers).status_code == 422, case
