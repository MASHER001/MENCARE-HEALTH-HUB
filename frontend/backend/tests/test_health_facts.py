from tests.conftest import make_token


BASE = "/api/v1/health-facts"


def payload(**overrides):
    data = {
        "title": "Hydration matters for urinary health",
        "description": "Drinking enough water can support normal urinary function.",
        "category": "Urinary Health",
        "source": "NHS",
        "source_url": "https://www.nhs.uk/conditions/urinary-tract-infections-utis/",
        "review_date": "2026-09-15",
    }
    data.update(overrides)
    return data


# --- Public reads -----------------------------------------------------------


def test_list_health_facts_is_public(client, repo):
    response = client.get(BASE)
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["title"] == "Aging can change urinary habits"
    assert body[0]["source"] == "NHS"
    assert body[0]["review_date"] == "2026-09-01"


def test_list_health_facts_returns_empty_list(client, repo):
    repo.items.clear()
    response = client.get(BASE)
    assert response.status_code == 200
    assert response.json() == []


def test_get_health_fact_by_id_is_public(client, repo):
    fact_id = next(iter(repo.items))
    response = client.get(f"{BASE}/{fact_id}")
    assert response.status_code == 200
    assert response.json()["id"] == fact_id


def test_get_missing_health_fact_returns_404(client):
    response = client.get(f"{BASE}/00000000-0000-4000-8000-000000000000")
    assert response.status_code == 404
    assert response.json()["detail"] == "Health fact not found."


def test_get_invalid_health_fact_id_returns_422(client):
    response = client.get(f"{BASE}/not-a-uuid")
    assert response.status_code == 422


# --- Admin-only writes: authentication and authorisation --------------------


def test_create_without_token_returns_401(client):
    response = client.post(BASE, json=payload())
    assert response.status_code == 401
    assert response.json()["detail"] == "Admin authentication required."


def test_create_with_non_admin_token_returns_403(client, user_token):
    response = client.post(BASE, json=payload(), headers={"Authorization": f"Bearer {user_token}"})
    assert response.status_code == 403
    assert response.json()["detail"] == "This account does not have admin access."


def test_create_with_bad_signature_token_returns_401(client):
    bad_token = make_token(admin_role=True, secret="wrong-secret-wrong-secret-wrong-secret")
    response = client.post(BASE, json=payload(), headers={"Authorization": f"Bearer {bad_token}"})
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid admin token."


def test_create_with_expired_token_returns_401(client):
    expired = make_token(admin_role=True, expires_in_seconds=-60)
    response = client.post(BASE, json=payload(), headers={"Authorization": f"Bearer {expired}"})
    assert response.status_code == 401
    assert response.json()["detail"] == "Admin token has expired."


def test_malformed_authorization_header_returns_401(client):
    response = client.post(BASE, json=payload(), headers={"Authorization": "Bearer not.a.jwt"})
    assert response.status_code == 401


# --- Admin writes: create, update, delete -----------------------------------


def test_admin_can_create_health_fact(client, repo, admin_token):
    response = client.post(
        BASE,
        json=payload(),
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["title"] == "Hydration matters for urinary health"
    assert body["review_date"] == "2026-09-15"
    assert len(repo.items) == 2

    list_response = client.get(BASE)
    assert len(list_response.json()) == 2


def test_allowlisted_email_is_admin(client, repo):
    token = make_token(email="listed-admin@example.com", admin_role=False)
    response = client.post(
        BASE,
        json=payload(),
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 201


def test_create_validation_rejects_bad_payloads(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    cases = [
        payload(title=""),
        payload(title="x"),
        payload(description=" "),
        payload(source=""),
        payload(source_url="not-a-url"),
        {key: value for key, value in payload().items() if key != "review_date"},
        {key: value for key, value in payload().items() if key != "source"},
    ]
    for case in cases:
        response = client.post(BASE, json=case, headers=headers)
        assert response.status_code == 422, case


def test_create_allows_empty_source_url(client, admin_token):
    response = client.post(
        BASE,
        json=payload(source_url=""),
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 201
    assert response.json()["source_url"] is None


def test_admin_can_update_health_fact(client, repo, admin_token):
    fact_id = next(iter(repo.items))
    response = client.put(
        f"{BASE}/{fact_id}",
        json={"title": "Updated title", "source_url": None},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Updated title"
    assert body["source_url"] is None
    assert body["description"] == repo.items[fact_id]["description"]


def test_update_requires_admin(client, repo, user_token):
    fact_id = next(iter(repo.items))
    response = client.put(
        f"{BASE}/{fact_id}",
        json={"title": "Not allowed"},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 403


def test_update_missing_fact_returns_404(client, admin_token):
    response = client.put(
        f"{BASE}/00000000-0000-4000-8000-000000000000",
        json={"title": "Missing"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Health fact not found."


def test_update_validation_and_empty_body(client, repo, admin_token):
    fact_id = next(iter(repo.items))
    headers = {"Authorization": f"Bearer {admin_token}"}
    assert client.put(f"{BASE}/{fact_id}", json={}, headers=headers).status_code == 422
    assert client.put(f"{BASE}/{fact_id}", json={"title": "x"}, headers=headers).status_code == 422
    assert client.put(f"{BASE}/{fact_id}", json={"source_url": "bad"}, headers=headers).status_code == 422


def test_admin_can_delete_health_fact(client, repo, admin_token):
    fact_id = next(iter(repo.items))
    response = client.delete(
        f"{BASE}/{fact_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 204
    assert response.content == b""
    assert fact_id not in repo.items
    assert client.get(f"{BASE}/{fact_id}").status_code == 404


def test_delete_requires_admin(client, repo, user_token):
    fact_id = next(iter(repo.items))
    response = client.delete(
        f"{BASE}/{fact_id}",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 403
    assert fact_id in repo.items


def test_delete_missing_fact_returns_404(client, admin_token):
    response = client.delete(
        f"{BASE}/00000000-0000-4000-8000-000000000000",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 404


def test_health_endpoint(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
