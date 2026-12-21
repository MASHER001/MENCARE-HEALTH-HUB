import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.facilities import get_facility_repository
from tests.conftest import InMemoryContentRepository

BASE = "/api/v1/facilities"


@pytest.fixture
def repo():
    repository = InMemoryContentRepository()
    repository.add(
        name="Central Urology Clinic",
        type="Urology clinic",
        location="City Centre",
        address="12 Market Street",
        phone="+1 555 0101",
        email="clinic@example.com",
        services=["Urology", "STI testing"],
        opening_hours="Mon-Fri, 8:00-17:00",
        emergency=False,
        latitude=51.5,
        longitude=-0.1,
        description="Outpatient urology service.",
    )
    return repository


@pytest.fixture
def client(repo):
    app.dependency_overrides[get_facility_repository] = lambda: repo
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def payload(**overrides):
    data = {
        "name": "City Sexual Health Clinic",
        "type": "Sexual health clinic",
        "location": "City Centre",
        "services": ["STI testing", "Counselling"],
        "emergency": False,
    }
    data.update(overrides)
    return data


def test_list_and_get_are_public(client):
    response = client.get(BASE)
    assert response.status_code == 200
    body = response.json()
    assert body[0]["name"] == "Central Urology Clinic"
    assert body[0]["services"] == ["Urology", "STI testing"]
    assert body[0]["opening_hours"] == "Mon-Fri, 8:00-17:00"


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
    body = created.json()
    assert body["type"] == "Sexual health clinic"
    assert body["emergency"] is False

    updated = client.put(
        f"{BASE}/{body['id']}",
        json={"emergency": True, "opening_hours": "Daily, 9:00-20:00"},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["emergency"] is True
    assert updated.json()["opening_hours"] == "Daily, 9:00-20:00"

    assert client.delete(f"{BASE}/{body['id']}", headers=headers).status_code == 204
    assert body["id"] not in repo.items


def test_validation_rejects_bad_payloads(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    for case in (
        payload(name=""),
        payload(name="x"),
        payload(latitude=120),
        payload(longitude=200),
        {"location": "No name"},
    ):
        assert client.post(BASE, json=case, headers=headers).status_code == 422, case
