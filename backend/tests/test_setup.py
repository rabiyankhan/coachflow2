from unittest.mock import AsyncMock, patch


def test_get_config(client, auth_headers):
    resp = client.get("/api/setup/config", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "centre_name" in data
    assert "courses" in data
    assert isinstance(data["courses"], list)


def test_update_config(client, auth_headers):
    resp = client.put("/api/setup/config", headers=auth_headers, json={
        "centre_name": "Apex IIT Academy",
        "tagline": "Your path to IIT starts here",
        "courses": [
            {
                "name": "JEE Mains",
                "fee_monthly": "3000",
                "fee_annual": "30000",
                "duration": "1 Year",
                "description": "Comprehensive JEE preparation"
            }
        ],
        "custom_faqs": [
            {"question": "Is study material included?", "answer": "Yes, fully included."}
        ]
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["centre_name"] == "Apex IIT Academy"
    assert len(data["courses"]) == 1
    assert data["courses"][0]["name"] == "JEE Mains"
    assert len(data["custom_faqs"]) == 1


def test_update_config_partial(client, auth_headers):
    """Partial updates should not wipe unset fields."""
    client.put("/api/setup/config", headers=auth_headers, json={"centre_name": "First Name"})
    resp = client.put("/api/setup/config", headers=auth_headers, json={"tagline": "New Tagline"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["tagline"] == "New Tagline"


def test_get_config_unauthenticated(client):
    resp = client.get("/api/setup/config")
    assert resp.status_code == 401


@patch(
    "app.services.whatsapp_service.WhatsAppService.verify_credentials",
    new_callable=AsyncMock,
)
@patch(
    "app.services.whatsapp_service.WhatsAppService.subscribe_app",
    new_callable=AsyncMock,
)
def test_connect_whatsapp_saves_meta_credentials(
    mock_subscribe, mock_verify, client, auth_headers, db
):
    mock_verify.return_value = {"display_phone_number": "+1 555-0100"}
    mock_subscribe.return_value = {"success": True}

    response = client.post(
        "/api/setup/connect-whatsapp",
        headers=auth_headers,
        json={
            "access_token": "test-token",
            "phone_number_id": "1234567890",
            "waba_id": "9876543210",
        },
    )

    assert response.status_code == 200
    assert response.json()["meta_connected"] is True
    assert response.json()["whatsapp_number"] == "+1 555-0100"
    mock_subscribe.assert_awaited_once_with("9876543210")

    from app.models import Tenant
    tenant = db.query(Tenant).filter(Tenant.email == "test@example.com").first()
    assert tenant.meta_access_token == "test-token"
    assert tenant.meta_phone_number_id == "1234567890"
    assert tenant.meta_waba_id == "9876543210"


def test_disconnect_whatsapp_clears_meta_credentials(client, auth_headers, db):
    from app.models import Tenant
    tenant = db.query(Tenant).filter(Tenant.email == "test@example.com").first()
    tenant.meta_access_token = "test-token"
    tenant.meta_phone_number_id = "1234567890"
    tenant.meta_waba_id = "9876543210"
    tenant.whatsapp_number = "+1 555-0100"
    db.commit()

    response = client.delete("/api/setup/disconnect-whatsapp", headers=auth_headers)

    assert response.status_code == 200
    assert response.json()["meta_connected"] is False
    assert response.json()["whatsapp_number"] is None
