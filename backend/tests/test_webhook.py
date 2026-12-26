"""Meta webhook tests; external API calls are mocked."""
import hashlib
import hmac
import json
from unittest.mock import AsyncMock, patch

from app.config import settings


def _get_tenant_id(client, auth_headers) -> str:
    return client.get("/api/auth/me", headers=auth_headers).json()["id"]


def _signed_post(client, payload, secret="test-meta-secret"):
    body = json.dumps(payload, separators=(",", ":"))
    signature = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    return client.post(
        "/api/webhook",
        content=body,
        headers={
            "Content-Type": "application/json",
            "X-Hub-Signature-256": f"sha256={signature}",
        },
    )


def _meta_payload(phone_number_id, messages=None, statuses=None):
    value = {
        "messaging_product": "whatsapp",
        "metadata": {
            "display_phone_number": "+1 555-0100",
            "phone_number_id": phone_number_id,
        },
    }
    if messages is not None:
        value["messages"] = messages
    if statuses is not None:
        value["statuses"] = statuses
    return {
        "object": "whatsapp_business_account",
        "entry": [{"id": "test-waba", "changes": [{"field": "messages", "value": value}]}],
    }


def test_meta_webhook_verification(client, monkeypatch):
    monkeypatch.setattr(settings, "META_WEBHOOK_VERIFY_TOKEN", "verify-me")
    response = client.get(
        "/api/webhook",
        params={
            "hub.mode": "subscribe",
            "hub.verify_token": "verify-me",
            "hub.challenge": "12345",
        },
    )
    assert response.status_code == 200
    assert response.text == "12345"

    rejected = client.get(
        "/api/webhook",
        params={
            "hub.mode": "subscribe",
            "hub.verify_token": "wrong",
            "hub.challenge": "12345",
        },
    )
    assert rejected.status_code == 403


def test_meta_webhook_rejects_bad_signature(client, monkeypatch):
    monkeypatch.setattr(settings, "META_APP_SECRET", "test-meta-secret")
    response = client.post(
        "/api/webhook",
        json={"object": "whatsapp_business_account", "entry": []},
    )
    assert response.status_code == 401


def test_meta_status_update_ignored(client, monkeypatch):
    monkeypatch.setattr(settings, "META_APP_SECRET", "test-meta-secret")
    response = _signed_post(
        client,
        _meta_payload("1234567890", statuses=[{"id": "wamid123", "status": "delivered"}]),
    )
    assert response.status_code == 200
    assert response.json()["detail"] == "status update ignored"


@patch("app.routers.webhook.generate_reply", new_callable=AsyncMock)
@patch("app.services.whatsapp_service.WhatsAppService.send_text", new_callable=AsyncMock)
def test_meta_webhook_creates_lead_and_reply(
    mock_send, mock_reply, client, auth_headers, db, monkeypatch
):
    mock_reply.return_value = "Our JEE course is ₹3,000/month. Would you like a demo?"
    mock_send.return_value = {"messages": [{"id": "wamid_test"}]}
    monkeypatch.setattr(settings, "META_APP_SECRET", "test-meta-secret")

    tenant_id = _get_tenant_id(client, auth_headers)
    from app.models import Tenant
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    tenant.meta_access_token = "fake-access-token"
    tenant.meta_phone_number_id = "1234567890"
    tenant.meta_waba_id = "9876543210"
    tenant.whatsapp_number = "+1 555-0100"
    db.commit()

    response = _signed_post(
        client,
        _meta_payload(
            "1234567890",
            messages=[{
                "from": "15550100000",
                "id": "wamid_inbound",
                "type": "text",
                "text": {"body": "I'm XYZ, can I book a demo class?"},
            }],
        ),
    )

    assert response.status_code == 200
    assert response.json()["status"] == "ok"

    from app.models import Lead, Message
    lead = db.query(Lead).filter(
        Lead.tenant_id == tenant_id,
        Lead.phone == "15550100000",
    ).first()
    assert lead is not None
    assert lead.name == "XYZ"
    outbound = db.query(Message).filter(
        Message.lead_id == lead.id,
        Message.direction == "outbound",
    ).first()
    assert outbound.wa_message_id == "wamid_test"
    mock_send.assert_awaited_once()
    assert mock_reply.return_value in mock_send.await_args.args
