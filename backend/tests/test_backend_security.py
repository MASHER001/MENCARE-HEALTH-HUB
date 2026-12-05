import logging
from datetime import datetime, timezone
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

from app.core.security import assert_permission, require_admin, user_has_admin_role
from app.main import app
from app.routes.media import ALLOWED_MEDIA
from app.schemas.content import ArticleCreate


client = TestClient(app)


def test_admin_role_is_not_read_from_user_editable_metadata():
    assert not user_has_admin_role({"user_metadata": {"role": "administrator"}})
    assert user_has_admin_role({"app_metadata": {"role": "administrator"}})
    assert not user_has_admin_role(
        {"app_metadata": {"role": "administrator", "is_active": False}}
    )


def test_supabase_clients_accept_publishable_and_secret_key_formats(monkeypatch):
    from app.core.config import settings
    from app.database.supabase_client import get_admin_client, get_public_client

    monkeypatch.setattr(settings, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(settings, "SUPABASE_ANON_KEY", "sb_publishable_" + "A" * 32)
    monkeypatch.setattr(
        settings, "SUPABASE_SERVICE_ROLE_KEY", "sb_secret_" + "B" * 32
    )

    get_public_client()
    get_admin_client()


def test_reviewer_cannot_write_articles_but_can_review():
    reviewer = {
        "admin_account": {
            "admin_roles": {
                "name": "reviewer",
                "permissions": ["content:read", "content:review"],
            }
        }
    }

    assert_permission(reviewer, "content:review")
    with pytest.raises(HTTPException) as error:
        assert_permission(reviewer, "content:write")
    assert error.value.status_code == 403


def test_trusted_role_claim_alone_is_not_enough(monkeypatch):
    import app.core.security as security

    monkeypatch.setattr(security, "get_admin_account", lambda user_id: None)
    with pytest.raises(HTTPException) as error:
        require_admin(
            {
                "id": str(uuid4()),
                "app_metadata": {"role": "administrator"},
            }
        )
    assert error.value.status_code == 403


def test_published_article_requires_review_and_sources():
    with pytest.raises(HTTPException) as error:
        from app.services.content_service import _assert_publishable

        _assert_publishable(
            {"status": "published", "review_status": "approved", "sources": []}
        )
    assert error.value.status_code == 409


def test_contact_submission_removes_markup_and_honeypot_is_not_saved(monkeypatch):
    from app.schemas.content import ContactSubmission
    from app.services import content_service

    submission = ContactSubmission(
        name="<b>Alex</b>",
        email="alex@example.org",
        subject="General question",
        message="<script>alert(1)</script>Please contact me about the service.",
        website="automated spam",
    )
    assert submission.name == "Alex"
    assert "script" not in submission.message

    def fail_if_saved():
        raise AssertionError("Honeypot submissions must not be stored.")

    monkeypatch.setattr(content_service, "get_admin_client", fail_if_saved)
    content_service.submit_contact(submission.model_dump(mode="json"))


def test_contact_endpoint_returns_generic_acknowledgement(monkeypatch):
    from app.services import content_service

    submitted = []
    monkeypatch.setattr(
        content_service,
        "submit_contact",
        lambda data: submitted.append(data),
    )
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "Alex",
            "email": "alex@example.org",
            "subject": "General question",
            "message": "I would like general platform information.",
            "website": "",
        },
    )
    assert response.status_code == 202
    assert response.json() == {"message": "Your enquiry has been received."}
    assert submitted[0]["name"] == "Alex"


def test_public_article_listing_does_not_require_authentication(monkeypatch):
    from app.services import content_service

    article_id = uuid4()
    now = datetime.now(timezone.utc).isoformat()
    monkeypatch.setattr(
        content_service,
        "list_articles",
        lambda **kwargs: (
            [
                {
                    "id": article_id,
                    "title": "Understanding prostate health",
                    "slug": "understanding-prostate-health",
                    "summary": "A general introduction to prostate health.",
                    "content": "This educational article explains key facts and care options.",
                    "category": "Prostate Health",
                    "featured_image_url": None,
                    "sources": ["https://example.org/reference"],
                    "is_featured": False,
                    "review_status": "approved",
                    "reviewed_at": now,
                    "status": "published",
                    "published_at": now,
                    "created_at": now,
                    "updated_at": now,
                }
            ]
            if kwargs["public_only"]
            else []
        ),
    )
    response = client.get("/api/v1/articles")
    assert response.status_code == 200
    assert response.json()[0]["slug"] == "understanding-prostate-health"


def test_admin_workspace_is_protected():
    response = client.get("/api/v1/admin/users")
    assert response.status_code == 401


def test_media_file_content_must_match_declared_mime_type():
    extension, validator = ALLOWED_MEDIA["image/png"]
    assert extension == ".png"
    assert validator(b"\x89PNG\r\n\x1a\nvalid image bytes")
    assert not validator(b"<svg><script>alert(1)</script></svg>")


def test_new_article_defaults_to_pending_clinical_review():
    payload = ArticleCreate(
        title="Men's health overview",
        summary="An educational overview of men's health topics.",
        content="This article provides general information and explains when to seek care.",
        category="Prostate Health",
        status="draft",
    )
    assert payload.review_status == "pending_review"


def test_login_rate_limit_uses_shared_store_and_hashed_client_identity(monkeypatch):
    from app.middleware import rate_limit

    calls = []

    class RpcResult:
        data = 0

    class FakeClient:
        def rpc(self, function_name, params):
            calls.append((function_name, params))
            return self

        def execute(self):
            return RpcResult()

    monkeypatch.setattr(rate_limit.settings, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(rate_limit.settings, "SUPABASE_SERVICE_ROLE_KEY", "test-service-key")
    monkeypatch.setattr(rate_limit, "get_admin_client", FakeClient)
    request = Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/auth/login",
            "headers": [],
            "client": ("192.0.2.10", 12345),
            "server": ("testserver", 80),
            "scheme": "http",
            "query_string": b"",
        }
    )

    rate_limit.enforce_rate_limit(
        request, action="admin-login", limit=5, window_seconds=900
    )

    function_name, params = calls[0]
    assert function_name == "consume_admin_login_rate_limit"
    assert len(params["p_identifier_hash"]) == 64
    assert "192.0.2.10" not in params["p_identifier_hash"]
    assert params["p_limit"] == 5
    assert params["p_window_seconds"] == 900


def test_login_rate_limit_returns_retry_after_from_shared_store(monkeypatch):
    from app.middleware import rate_limit

    class RpcResult:
        data = 42

    class FakeClient:
        def rpc(self, function_name, params):
            return self

        def execute(self):
            return RpcResult()

    monkeypatch.setattr(rate_limit.settings, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(rate_limit.settings, "SUPABASE_SERVICE_ROLE_KEY", "test-service-key")
    monkeypatch.setattr(rate_limit, "get_admin_client", FakeClient)
    request = Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/auth/login",
            "headers": [],
            "client": ("192.0.2.10", 12345),
            "server": ("testserver", 80),
            "scheme": "http",
            "query_string": b"",
        }
    )

    with pytest.raises(HTTPException) as error:
        rate_limit.enforce_rate_limit(
            request, action="admin-login", limit=5, window_seconds=900
        )

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"] == "42"


def test_production_settings_reject_missing_supabase_configuration():
    from pydantic import ValidationError

    from app.core.config import Settings

    with pytest.raises(ValidationError, match="Production requires SUPABASE_URL"):
        Settings(ENVIRONMENT="production", _env_file=None)


def test_production_settings_require_https_origins_and_supabase_url():
    from pydantic import ValidationError

    from app.core.config import Settings

    base = {
        "ENVIRONMENT": "production",
        "SUPABASE_URL": "https://project.supabase.co",
        "SUPABASE_ANON_KEY": "public-key",
        "SUPABASE_SERVICE_ROLE_KEY": "server-key",
    }

    settings = Settings(
        **base, CORS_ORIGINS=["https://mencare.example"], _env_file=None
    )
    assert settings.cors_origin_list == ["https://mencare.example"]

    with pytest.raises(ValidationError, match="exact HTTPS origins"):
        Settings(**base, CORS_ORIGINS=["http://localhost:5500"], _env_file=None)


def test_unexpected_request_failure_logs_traceback_but_keeps_generic_response(
    monkeypatch, caplog
):
    from app.routes import facilities

    def fail_public_client():
        raise RuntimeError("Supabase public configuration is missing.")

    monkeypatch.setattr(facilities, "get_public_client", fail_public_client)
    with caplog.at_level(logging.ERROR, logger="app.main"):
        response = TestClient(app, raise_server_exceptions=False).get(
            "/api/v1/facilities"
        )

    assert response.status_code == 500
    assert response.json() == {"detail": "An unexpected server error occurred."}
    assert "fail_public_client" in caplog.text
    assert "Supabase public configuration is missing." not in caplog.text
