import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.categories import get_category_repository
from tests.conftest import InMemoryContentRepository

BASE = "/api/v1/categories"


@pytest.fixture
def repo():
    repository = InMemoryContentRepository()
    repository.add(
        name="Prostate Health",
        slug="prostate-health",
        description="Topics about the prostate.",
    )
    return repository


@pytest.fixture
def client(repo):
    app.dependency_overrides[get_category_repository] = lambda: repo
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def payload(**overrides):
    data = {
        "name": "Urinary Health",
        "slug": "urinary-health",
        "description": "Topics about the urinary tract.",
    }
    data.update(overrides)
    return data


def test_list_and_get_are_public(client):
    response = client.get(BASE)
    assert response.status_code == 200
    assert response.json()[0]["slug"] == "prostate-health"


def test_get_missing_returns_404(client):
    response = client.get(f"{BASE}/00000000-0000-4000-8000-000000000000")
    assert response.status_code == 404
    assert response.json()["detail"] == "Category not found."


def test_write_requires_admin(client):
    assert client.post(BASE, json=payload()).status_code == 401
    listed = client.get(BASE).json()[0]["id"]
    assert client.put(f"{BASE}/{listed}", json={"name": "New"}).status_code == 401
    assert client.delete(f"{BASE}/{listed}").status_code == 401


def test_non_admin_is_forbidden(client, user_token):
    response = client.post(
        BASE, json=payload(), headers={"Authorization": f"Bearer {user_token}"}
    )
    assert response.status_code == 403


def test_admin_crud_flow(client, repo, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    created = client.post(BASE, json=payload(), headers=headers)
    assert created.status_code == 201
    body = created.json()
    assert body["slug"] == "urinary-health"
    assert body["id"] in repo.items

    updated = client.put(
        f"{BASE}/{body['id']}", json={"name": "Urinary Care"}, headers=headers
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Urinary Care"
    assert updated.json()["slug"] == "urinary-health"

    deleted = client.delete(f"{BASE}/{body['id']}", headers=headers)
    assert deleted.status_code == 204
    assert body["id"] not in repo.items
    assert client.get(f"{BASE}/{body['id']}").status_code == 404


def test_validation_rejects_bad_payloads(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    assert client.post(BASE, json=payload(slug="Bad Slug"), headers=headers).status_code == 422
    assert client.post(BASE, json=payload(name=""), headers=headers).status_code == 422
    assert client.post(BASE, json={"name": "No slug"}, headers=headers).status_code == 422


def test_update_empty_and_missing(client, repo, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    item_id = next(iter(repo.items))
    assert client.put(f"{BASE}/{item_id}", json={}, headers=headers).status_code == 422
    missing = "00000000-0000-4000-8000-000000000000"
    assert client.put(f"{BASE}/{missing}", json={"name": "Absent"}, headers=headers).status_code == 404
    assert client.delete(f"{BASE}/{missing}", headers=headers).status_code == 404
