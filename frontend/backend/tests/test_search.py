from fastapi.testclient import TestClient

from app.main import app
from app.routes import search as search_route

BASE = "/api/v1/search"


def test_search_requires_query():
    with TestClient(app) as client:
        assert client.get(BASE).status_code == 422
        assert client.get(BASE, params={"q": ""}).status_code == 422
        assert client.get(BASE, params={"q": "uti", "limit": 0}).status_code == 422
        assert client.get(BASE, params={"q": "uti", "limit": 100}).status_code == 422


def test_search_returns_grouped_results(monkeypatch):
    captured = {}

    def fake_search(query, limit=10):
        captured["query"] = query
        captured["limit"] = limit
        return {
            "conditions": [{"id": "c1", "name": "UTI", "slug": "uti", "definition": "Infection."}],
            "symptoms": [{"id": "s1", "name": "Burning", "slug": "burning", "description": "Pain."}],
            "health_facts": [{"id": "f1", "title": "Fact", "description": "Text."}],
            "myth_facts": [{"id": "m1", "myth": "Myth", "fact": "Fact."}],
            "facilities": [{"id": "p1", "name": "Clinic", "location": "City"}],
        }

    monkeypatch.setattr(search_route, "global_search", fake_search)

    with TestClient(app) as client:
        response = client.get(BASE, params={"q": "uti", "limit": 5})

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"conditions", "symptoms", "health_facts", "myth_facts", "facilities"}
    assert body["conditions"][0]["slug"] == "uti"
    assert body["facilities"][0]["name"] == "Clinic"
    assert captured == {"query": "uti", "limit": 5}


def test_search_returns_503_when_backend_fails(monkeypatch):
    def failing_search(query, limit=10):
        raise RuntimeError("Supabase is not configured.")

    monkeypatch.setattr(search_route, "global_search", failing_search)

    with TestClient(app) as client:
        response = client.get(BASE, params={"q": "uti"})

    assert response.status_code == 503
    assert response.json()["detail"] == "Supabase is not configured."
