from app.models import Lead, Tenant
from datetime import datetime


def _create_lead(db, tenant_id: str, phone: str = "919876543210", name: str = "Test Student"):
    lead = Lead(
        tenant_id=tenant_id,
        phone=phone,
        name=name,
        status="new",
        last_message_at=datetime.utcnow(),
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


def test_list_leads_empty(client, auth_headers):
    resp = client.get("/api/leads", headers=auth_headers)
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


def test_list_leads_with_data(client, auth_headers, db):
    # Get tenant id from /me
    me = client.get("/api/auth/me", headers=auth_headers).json()
    _create_lead(db, me["id"], phone="919999000001")
    _create_lead(db, me["id"], phone="919999000002")

    resp = client.get("/api/leads", headers=auth_headers)
    assert resp.status_code == 200
    assert len(resp.json()) >= 2


def test_filter_by_status(client, auth_headers, db):
    me = client.get("/api/auth/me", headers=auth_headers).json()
    lead = _create_lead(db, me["id"], phone="919999000003")
    # Update status to enrolled
    client.patch(f"/api/leads/{lead.id}", headers=auth_headers, json={"status": "enrolled"})

    resp = client.get("/api/leads?status=enrolled", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert all(l["status"] == "enrolled" for l in data)


def test_update_lead(client, auth_headers, db):
    me = client.get("/api/auth/me", headers=auth_headers).json()
    lead = _create_lead(db, me["id"], phone="919999000004")

    resp = client.patch(f"/api/leads/{lead.id}", headers=auth_headers, json={
        "name": "Updated Name",
        "status": "demo_scheduled",
        "course_interest": "NEET",
        "notes": "Very interested",
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["name"] == "Updated Name"
    assert data["status"] == "demo_scheduled"
    assert data["course_interest"] == "NEET"


def test_get_lead_messages_empty(client, auth_headers, db):
    me = client.get("/api/auth/me", headers=auth_headers).json()
    lead = _create_lead(db, me["id"], phone="919999000005")

    resp = client.get(f"/api/leads/{lead.id}/messages", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json() == []


def test_lead_not_found(client, auth_headers):
    resp = client.get("/api/leads/00000000-0000-0000-0000-000000000000", headers=auth_headers)
    assert resp.status_code == 404


def test_delete_lead(client, auth_headers, db):
    me = client.get("/api/auth/me", headers=auth_headers).json()
    lead = _create_lead(db, me["id"], phone="919999000006")

    resp = client.delete(f"/api/leads/{lead.id}", headers=auth_headers)
    assert resp.status_code == 204

    resp2 = client.get(f"/api/leads/{lead.id}", headers=auth_headers)
    assert resp2.status_code == 404
