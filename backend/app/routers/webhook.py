"""Meta WhatsApp Cloud API webhook handlers."""
import hashlib
import hmac
import json
import logging
import re
from datetime import datetime

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Lead, Message, Tenant, TenantConfig
from app.services.ai_service import extract_lead_metadata, generate_reply
from app.services.followup_service import cancel_follow_ups, schedule_follow_ups
from app.services.whatsapp_service import get_whatsapp_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/webhook", tags=["webhook"])

_SELF_INTRODUCTION = re.compile(
    r"^\s*(?:i['’]?m|i\s+am)\s+"
    r"(?P<name>[^\W\d_]+(?:[’'-][^\W\d_]+)*(?:\s+[^\W\d_]+(?:[’'-][^\W\d_]+)*){0,2})"
    r"(?=\s*(?:[,!.?]|$)|\s+(?:can|could|would|want|need|like|please)\b)",
    re.IGNORECASE,
)


@router.get("")
def verify_webhook(
    mode: str | None = Query(None, alias="hub.mode"),
    verify_token: str | None = Query(None, alias="hub.verify_token"),
    challenge: str | None = Query(None, alias="hub.challenge"),
) -> PlainTextResponse:
    """Complete Meta's one-time webhook callback verification."""
    if not settings.META_WEBHOOK_VERIFY_TOKEN:
        raise HTTPException(status_code=503, detail="Meta webhook verify token is not configured")
    if mode == "subscribe" and challenge is not None and hmac.compare_digest(
        verify_token or "", settings.META_WEBHOOK_VERIFY_TOKEN
    ):
        return PlainTextResponse(challenge or "")
    raise HTTPException(status_code=403, detail="Webhook verification failed")


def _get_text_from_message(message: dict) -> str | None:
    message_type = message.get("type")
    if message_type == "text":
        return message.get("text", {}).get("body")
    if message_type == "button":
        return message.get("button", {}).get("text")
    if message_type == "interactive":
        interactive = message.get("interactive", {})
        if interactive.get("type") == "button_reply":
            return interactive.get("button_reply", {}).get("title")
        if interactive.get("type") == "list_reply":
            return interactive.get("list_reply", {}).get("title")
    return None


async def _process_message(
    tenant: Tenant,
    message: dict,
    db: Session,
) -> None:
    text = _get_text_from_message(message)
    sender_phone = message.get("from")
    if not text or not sender_phone:
        return

    if tenant.subscription_status in ("expired", "cancelled"):
        logger.warning("Tenant %s has inactive subscription; skipping reply", tenant.id)
        return

    lead = db.query(Lead).filter(
        Lead.tenant_id == tenant.id,
        Lead.phone == sender_phone,
    ).first()

    is_new_lead = lead is None
    if is_new_lead:
        lead = Lead(
            tenant_id=tenant.id,
            phone=sender_phone,
            status="new",
            last_message_at=datetime.utcnow(),
        )
        db.add(lead)
        db.flush()

    self_introduction = _SELF_INTRODUCTION.match(text)
    if self_introduction:
        lead.name = self_introduction.group("name")

    lead.last_message_at = datetime.utcnow()
    inbound_msg = Message(
        tenant_id=tenant.id,
        lead_id=lead.id,
        direction="inbound",
        content=text,
        wa_message_id=message.get("id"),
    )
    db.add(inbound_msg)
    db.commit()

    if not is_new_lead and lead.status in ("new", "follow_up"):
        lead.status = "follow_up"
        cancel_follow_ups(lead.id, db)

    past_messages = (
        db.query(Message)
        .filter(Message.lead_id == lead.id)
        .order_by(Message.created_at)
        .limit(20)
        .all()
    )
    history = [
        {
            "role": "user" if item.direction == "inbound" else "assistant",
            "content": item.content,
        }
        for item in past_messages[:-1]
    ]

    config: TenantConfig = tenant.config
    if not config:
        config = TenantConfig(tenant_id=tenant.id)

    reply = await generate_reply(config, history, text)
    wa = get_whatsapp_service(tenant.meta_access_token, tenant.meta_phone_number_id)
    response = await wa.send_text(sender_phone, reply)
    response_messages = response.get("messages", [])
    outbound_msg = Message(
        tenant_id=tenant.id,
        lead_id=lead.id,
        direction="outbound",
        content=reply,
        wa_message_id=response_messages[0].get("id") if response_messages else None,
    )
    db.add(outbound_msg)

    if len(past_messages) in (3, 7, 15):
        conversation_text = "\n".join(
            f"{'User' if item.direction == 'inbound' else 'Bot'}: {item.content}"
            for item in past_messages
        )
        metadata = await extract_lead_metadata(conversation_text)
        if metadata.get("name") and not lead.name:
            lead.name = metadata["name"]
        if metadata.get("course_interest") and not lead.course_interest:
            lead.course_interest = metadata["course_interest"]

    db.commit()

    if is_new_lead:
        schedule_follow_ups(lead, config, db)


@router.post("")
async def receive_message(
    request: Request,
    db: Session = Depends(get_db),
    x_hub_signature_256: str | None = Header(None),
):
    """Validate and process Meta webhook events for all connected tenants."""
    if not settings.META_APP_SECRET:
        raise HTTPException(status_code=503, detail="Meta app secret is not configured")

    body = await request.body()
    expected_signature = "sha256=" + hmac.new(
        settings.META_APP_SECRET.encode(),
        body,
        hashlib.sha256,
    ).hexdigest()
    if not x_hub_signature_256 or not hmac.compare_digest(
        x_hub_signature_256, expected_signature
    ):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    try:
        payload = json.loads(body)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON payload") from exc
    if not isinstance(payload, dict) or not isinstance(payload.get("entry", []), list):
        raise HTTPException(status_code=400, detail="Invalid Meta webhook event")

    has_statuses = False
    for entry in payload.get("entry", []):
        for change in entry.get("changes", []):
            value = change.get("value", {})
            if value.get("statuses"):
                has_statuses = True
            phone_number_id = value.get("metadata", {}).get("phone_number_id")
            messages = value.get("messages", [])
            if not phone_number_id or not messages:
                continue

            tenant = db.query(Tenant).filter(
                Tenant.meta_phone_number_id == phone_number_id,
                Tenant.meta_access_token.is_not(None),
                Tenant.is_active.is_(True),
            ).first()
            if not tenant:
                logger.warning("No active tenant found for Meta phone number ID %s", phone_number_id)
                continue

            for message in messages:
                await _process_message(tenant, message, db)

    if has_statuses and not any(
        change.get("value", {}).get("messages")
        for entry in payload.get("entry", [])
        for change in entry.get("changes", [])
    ):
        return {"status": "ok", "detail": "status update ignored"}
    return {"status": "ok"}
