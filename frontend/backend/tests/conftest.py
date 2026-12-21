import os
import uuid
from datetime import datetime, timedelta, timezone

# Set test environment before importing the app so Settings picks it up.
TEST_JWT_SECRET = "test-jwt-secret-with-enough-length-32-bytes"
os.environ["SUPABASE_URL"] = "https://example.supabase.co"
os.environ["SUPABASE_ANON_KEY"] = "test-anon-key"
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "test-service-role-key"
os.environ["SUPABASE_JWT_SECRET"] = TEST_JWT_SECRET
os.environ["SUPABASE_JWT_AUDIENCE"] = "authenticated"
os.environ["ADMIN_EMAILS"] = "listed-admin@example.com"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

import jwt
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.health_facts import get_health_fact_repository


class InMemoryContentRepository:
    """Small in-memory CRUD store shared by the content route tests."""

    def __init__(self):
        self.items: dict[str, dict] = {}

    def add(self, **fields) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        item = {
            "id": str(uuid.uuid4()),
            "created_at": now,
            "updated_at": now,
            **fields,
        }
        self.items[item["id"]] = item
        return item

    def list(self):
        return list(self.items.values())

    def get(self, item_id):
        return self.items.get(item_id)

    def create(self, data):
        return self.add(**data)

    def update(self, item_id, data):
        if item_id not in self.items:
            return None
        self.items[item_id].update(data)
        self.items[item_id]["updated_at"] = datetime.now(timezone.utc).isoformat()
        return self.items[item_id]

    def delete(self, item_id):
        return self.items.pop(item_id, None) is not None


class InMemoryHealthFactRepository:
    def __init__(self):
        self.items: dict[str, dict] = {}

    def seed(self, **overrides) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        item = {
            "id": str(uuid.uuid4()),
            "title": "Aging can change urinary habits",
            "description": "Some changes in urination can happen with age.",
            "category": "Prostate Health",
            "source": "NHS",
            "source_url": "https://www.nhs.uk/conditions/prostate-problems/",
            "review_date": "2026-09-01",
            "created_at": now,
            "updated_at": now,
        }
        item.update(overrides)
        self.items[item["id"]] = item
        return item

    def list(self):
        return list(self.items.values())

    def get(self, fact_id):
        return self.items.get(fact_id)

    def create(self, data):
        now = datetime.now(timezone.utc).isoformat()
        item = {
            "id": str(uuid.uuid4()),
            "created_at": now,
            "updated_at": now,
            **data,
        }
        self.items[item["id"]] = item
        return item

    def update(self, fact_id, data):
        if fact_id not in self.items:
            return None
        self.items[fact_id].update(data)
        self.items[fact_id]["updated_at"] = datetime.now(timezone.utc).isoformat()
        return self.items[fact_id]

    def delete(self, fact_id):
        return self.items.pop(fact_id, None) is not None


def make_token(
    *,
    sub: str | None = None,
    email: str = "admin@example.com",
    admin_role: bool = False,
    secret: str = TEST_JWT_SECRET,
    expires_in_seconds: int = 3600,
) -> str:
    payload = {
        "sub": sub or str(uuid.uuid4()),
        "email": email,
        "aud": "authenticated",
        "role": "authenticated",
        "exp": datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds),
    }
    if admin_role:
        payload["app_metadata"] = {"role": "admin"}
    return jwt.encode(payload, secret, algorithm="HS256")


@pytest.fixture
def repo():
    repository = InMemoryHealthFactRepository()
    repository.seed()
    return repository


@pytest.fixture
def client(repo):
    app.dependency_overrides[get_health_fact_repository] = lambda: repo
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def content_repo():
    return InMemoryContentRepository()


@pytest.fixture
def admin_token():
    return make_token(email="admin@example.com", admin_role=True)


@pytest.fixture
def user_token():
    return make_token(email="person@example.com", admin_role=False)
