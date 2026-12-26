import asyncio
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, patch

from app.models import FollowUpJob, Lead, Tenant, TenantConfig
from app.services.followup_service import dispatch_pending_follow_ups


def test_due_followup_uses_meta_template(db):
    tenant = Tenant(
        email="followup@example.com",
        password_hash="hash",
        owner_name="Owner",
        subscription_status="trial",
        meta_access_token="token",
        meta_phone_number_id="phone-id",
        meta_waba_id="waba-id",
        whatsapp_number="+1 555-0100",
    )
    db.add(tenant)
    db.flush()
    config = TenantConfig(tenant_id=tenant.id, centre_name="Apex Academy")
    lead = Lead(tenant_id=tenant.id, phone="15550100000", name="Sam")
    db.add_all([config, lead])
    db.flush()
    job = FollowUpJob(
        tenant_id=tenant.id,
        lead_id=lead.id,
        day_number=1,
        scheduled_at=datetime.utcnow() - timedelta(minutes=1),
        message_content="Hi Sam, checking in about your inquiry.",
        status="pending",
    )
    db.add(job)
    db.commit()

    with patch(
        "app.services.whatsapp_service.WhatsAppService.send_template",
        new_callable=AsyncMock,
    ) as mock_send:
        asyncio.run(dispatch_pending_follow_ups(db))

    mock_send.assert_awaited_once_with(
        "15550100000",
        "coachflow_followup",
        "en",
        ["Apex Academy", "Hi Sam, checking in about your inquiry."],
    )
    assert job.status == "sent"
