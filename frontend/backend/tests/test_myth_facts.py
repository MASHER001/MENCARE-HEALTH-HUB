import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.myth_facts import get_myth_fact_repository
from tests.conftest import InMemoryContentRepository

BASE = "/api/v1/myth-facts"


@pytest.fixture
def repo():
    repository = InMemoryContentRepository()
    repository.add(
        myth="UTIs only affect women.",
        fact="UTIs can affect men too.",
        explanation="Men can develop UTIs, especially with urinary blockages.",
        category="Urinary Health",
        source="CDC",
        source_url="https://www.cdc.gov/antibiotic-use/uti.html",
        review_date="2026-09-01",
    )
    return repository


@pytest.fixture
def client(repo):
    app.dependency_overrides[get_myth_fact_repository] = lambda: repo
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def payload(**overrides):
    data = {
        "myth": "Erectile problems are always caused by stress.",
        "fact": "They can have several causes.",
        "explanation": "A medical review can help find the cause.",
        "category": "Sexual Health",
        "source": "NIDDK",
        "source_url": "https://www.niddk.nih.gov/",
        "review_date": "2026-09-15",
    }
    data.update(overrides)
    return data


def test_list_and_get_are_public(client):
    response = client.get(BASE)
    assert response.status_code == 200
    body = response.json()
    assert body[0]["myth"] == "UTIs only affect women."
    assert body[0]["category"] == "Urinary Health"

    single = client.get(f"{BASE}/{body[0]['id']}")
    assert single.status_code == 200
    assert single.json()["source_url"].startswith("https://")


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
    assert body["category"] == "Sexual Health"

    updated = client.put(
        f"{BASE}/{body['id']}",
        json={"fact": "Updated fact.", "source_url": None},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["fact"] == "Updated fact."
    assert updated.json()["source_url"] is None

    assert client.delete(f"{BASE}/{body['id']}", headers=headers).status_code == 204
    assert body["id"] not in repo.items


def test_review_date_defaults_to_today(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    data = payload()
    data.pop("review_date")
    response = client.post(BASE, json=data, headers=headers)
    assert response.status_code == 201
    assert response.json()["review_date"]


def test_create_allows_empty_source_url(client, admin_token):
    response = client.post(
        BASE,
        json=payload(source_url=""),
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 201
    assert response.json()["source_url"] is None


def test_validation_rejects_bad_payloads(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    for case in (
        payload(myth=""),
        payload(fact="x"),
        payload(source=""),
        payload(source_url="bad"),
        {key: value for key, value in payload().items() if key != "fact"},
    ):
        assert client.post(BASE, json=case, headers=headers).status_code == 422, case
