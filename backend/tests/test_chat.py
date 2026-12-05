from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.main import app
from app.schemas.chat import ChatMessageRequest, KnowledgeDocumentCreate
from app.services import chat_service, knowledge_service

client = TestClient(app)


def test_chat_routes_are_registered():
    paths = client.get("/openapi.json").json()["paths"]
    for path in (
        "/api/v1/chat/message",
        "/api/v1/chat/suggestions",
        "/api/v1/chat/sources/{source_id}",
        "/api/v1/chat/feedback",
        "/api/v1/chat/session",
        "/api/v1/admin/knowledge",
        "/api/v1/admin/knowledge/upload",
    ):
        assert path in paths


def test_chat_suggestions_disclose_external_processing_and_privacy_policy():
    response = client.get("/api/v1/chat/suggestions")

    assert response.status_code == 200
    result = response.json()
    assert result["registration_required"] is False
    assert "provider" in result["privacy_notice"]
    assert "privacy information" in result["privacy_notice"]
    assert result["suggestions"]


def test_chat_requires_explicit_external_processing_consent():
    response = client.post(
        "/api/v1/chat/message",
        json={"message": "What should I know about prostate health?"},
    )

    assert response.status_code == 428
    assert "privacy_notice" in response.json()["detail"]


def test_no_evidence_does_not_call_ai_provider(monkeypatch):
    monkeypatch.setattr(chat_service, "search_approved_knowledge", lambda *args, **kwargs: [])

    async def fail_if_called(*args, **kwargs):
        raise AssertionError("The provider must not be called without retrieved evidence.")

    monkeypatch.setattr(chat_service, "_call_provider", fail_if_called)
    response = client.post(
        "/api/v1/chat/message",
        json={
            "message": "What should I know about prostate health?",
            "consent_to_external_processing": True,
        },
    )

    assert response.status_code == 200
    assert response.json()["sources"] == []
    assert "could not find enough information" in response.json()["answer"]


def test_emergency_warning_returns_fixed_urgent_guidance_without_provider(monkeypatch):
    monkeypatch.setattr(
        chat_service,
        "search_approved_knowledge",
        lambda *args, **kwargs: [],
    )

    async def fail_if_called(*args, **kwargs):
        raise AssertionError("Urgent warning signs must not be routed to model generation.")

    monkeypatch.setattr(chat_service, "_call_provider", fail_if_called)
    response = client.post(
        "/api/v1/chat/message",
        json={
            "message": "I have sudden severe testicular pain",
            "consent_to_external_processing": True,
        },
    )

    assert response.status_code == 200
    assert response.json()["urgency"] == "urgent"
    assert "nearest emergency facility" in response.json()["answer"]


def test_chat_feedback_is_not_stored_without_feedback_consent(monkeypatch):
    def fail_if_stored(*args, **kwargs):
        raise AssertionError("Feedback should not be stored without consent.")

    monkeypatch.setattr(chat_service, "save_feedback", fail_if_stored)
    response = client.post(
        "/api/v1/chat/feedback",
        json={"helpful": True, "reason": "clear"},
    )

    assert response.status_code == 202
    assert response.json()["recorded"] is False


def test_chat_rejects_unexpected_request_fields():
    response = client.post(
        "/api/v1/chat/message",
        json={
            "message": "What should I know about prostate health?",
            "consent_to_external_processing": True,
            "email": "person@example.org",
        },
    )

    assert response.status_code == 422


def test_admin_knowledge_routes_require_authentication():
    response = client.get("/api/v1/admin/knowledge")

    assert response.status_code == 401


def test_knowledge_document_sources_must_use_https_and_nonblank_content():
    payload = {
        "title": "Prostate health overview",
        "source_url": "http://www.who.int/health",
        "publisher": "World Health Organization",
        "topic": "Prostate health",
        "version": "2025-01",
        "content": "A" * 60,
    }

    try:
        KnowledgeDocumentCreate.model_validate(payload)
    except ValidationError as error:
        assert "HTTPS" in str(error)
    else:
        raise AssertionError("HTTP knowledge sources must be rejected.")


def test_knowledge_source_allowlist_requires_exact_domain_or_subdomain():
    assert knowledge_service._source_is_approved_domain("https://www.who.int/page")
    assert knowledge_service._source_is_approved_domain("https://health.go.ke/page")
    assert not knowledge_service._source_is_approved_domain("https://who.int.attacker.example/page")


def test_approval_update_is_conditioned_on_document_still_being_in_review(monkeypatch):
    operations = []

    class FakeQuery:
        def __init__(self):
            self.operation = "select"

        def select(self, fields):
            operations.append(("select", fields))
            return self

        def update(self, payload):
            self.operation = "update"
            operations.append(("update", payload))
            return self

        def eq(self, field, value):
            operations.append(("eq", field, value))
            return self

        def limit(self, value):
            return self

        def execute(self):
            if self.operation == "select":
                return SimpleNamespace(
                    data=[{"source_url": "https://www.who.int/health", "status": "in_review"}]
                )
            return SimpleNamespace(data=[])

    class FakeClient:
        def table(self, name):
            assert name == "knowledge_documents"
            return FakeQuery()

    monkeypatch.setattr(knowledge_service, "get_admin_client", FakeClient)
    with pytest.raises(HTTPException) as error:
        knowledge_service.approve_document(
            "00000000-0000-0000-0000-000000000001",
            "00000000-0000-0000-0000-000000000002",
        )

    assert error.value.status_code == 409
    assert ("eq", "status", "in_review") in operations


def test_chunking_preserves_long_unbroken_text():
    source = "x" * 4200

    chunks = knowledge_service._chunk_content(source)

    assert len(chunks) > 1
    assert all(chunks)
    assert all(set(chunk) == {"x"} for chunk in chunks)
    assert sum(map(len, chunks)) >= len(source)


def test_provider_answer_requires_source_citation_and_rejects_diagnosis_or_medication_directives():
    assert chat_service._answer_passes_safety_checks("Discuss this with a clinician [S1].", 1)
    assert not chat_service._answer_passes_safety_checks("You likely have prostatitis [S1].", 1)
    assert not chat_service._answer_passes_safety_checks("You could have an infection [S1].", 1)
    assert not chat_service._answer_passes_safety_checks("Take your medication [S1].", 1)
    assert not chat_service._answer_passes_safety_checks("Unaweza kuwa na maambukizi [S1].", 1)
    assert not chat_service._answer_passes_safety_checks("Tumia dawa kila siku [S1].", 1)
    assert not chat_service._answer_passes_safety_checks("Ask a clinician for advice.", 1)


def test_stateless_session_delete_succeeds_without_authentication():
    response = client.delete("/api/v1/chat/session")

    assert response.status_code == 204


def test_unversioned_chat_endpoint_is_available():
    response = client.get("/api/chat/suggestions")

    assert response.status_code == 200


def test_provider_receives_redacted_context_and_answer_cites_retrieved_source(monkeypatch):
    sent_messages = []
    monkeypatch.setattr(
        chat_service,
        "search_approved_knowledge",
        lambda *args, **kwargs: [
            {
                "source_id": "knowledge-00000000-0000-0000-0000-000000000001",
                "title": "Prostate health",
                "source_url": "https://www.who.int/health",
                "publisher": "World Health Organization",
                "publication_date": "2024-01-01",
                "reviewed_at": "2024-02-01T00:00:00Z",
                "topic": "Prostate health",
                "version": "2024",
                "content": "General educational information about prostate health.",
            }
        ],
    )

    async def fake_provider(messages):
        sent_messages.extend(messages)
        return "Prostate health includes general information to discuss with a clinician [S1]."

    monkeypatch.setattr(chat_service, "_call_provider", fake_provider)
    monkeypatch.setattr(chat_service, "_recommend_articles", lambda *args, **kwargs: [])
    monkeypatch.setattr(chat_service, "_recommend_facilities", lambda *args, **kwargs: [])
    response = client.post(
        "/api/v1/chat/message",
        json={
            "message": (
                "My name is Alex, I am Alex Smith, my email is alex@example.org, "
                "phone +254 712 345 678, my address: 12 Oak Street, date of birth: "
                "1985-06-22. Explain prostate health."
            ),
            "consent_to_external_processing": True,
        },
    )

    assert response.status_code == 200
    assert response.json()["sources"][0]["id"].startswith("knowledge-")
    assert "[S1]" in response.json()["answer"]
    serialized_provider_request = str(sent_messages)
    assert "alex@example.org" not in serialized_provider_request
    assert "+254 712 345 678" not in serialized_provider_request
    assert "My name is Alex" not in serialized_provider_request
    assert "Alex Smith" not in serialized_provider_request
    assert "Oak Street" not in serialized_provider_request
    assert "1985-06-22" not in serialized_provider_request


def test_diagnostic_or_medication_request_is_not_sent_to_provider(monkeypatch):
    monkeypatch.setattr(
        chat_service,
        "search_approved_knowledge",
        lambda *args, **kwargs: [],
    )

    async def fail_if_called(*args, **kwargs):
        raise AssertionError("Individual diagnosis or medication requests must not reach the provider.")

    monkeypatch.setattr(chat_service, "_call_provider", fail_if_called)
    response = client.post(
        "/api/v1/chat/message",
        json={
            "message": "What medicine should I take for prostate health?",
            "consent_to_external_processing": True,
        },
    )

    assert response.status_code == 200
    assert "can't diagnose" in response.json()["answer"]
