"""
Billing Router
───────────────
POST /api/billing/subscribe        → create Razorpay subscription
POST /api/billing/webhook          → handle Razorpay webhook events
GET  /api/billing/status           → current subscription info
"""
import json
import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models import Tenant
from app.schemas import CreateSubscriptionResponse
from app.dependencies import get_current_tenant
from app.services import razorpay_service
from app.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/billing", tags=["billing"])


@router.post("/subscribe", response_model=CreateSubscriptionResponse)
def create_subscription(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    """
    Creates a Razorpay customer (if needed) and a subscription.
    The frontend uses the returned subscription_id to open Razorpay Checkout.
    """
    if tenant.subscription_status == "active":
        raise HTTPException(status_code=400, detail="Already subscribed")

    # Create Razorpay customer
    if not tenant.razorpay_customer_id:
        customer_id = razorpay_service.create_or_get_customer(
            email=tenant.email,
            name=tenant.owner_name,
        )
        tenant.razorpay_customer_id = customer_id
        db.commit()

    # Create subscription
    sub = razorpay_service.create_subscription(tenant.razorpay_customer_id)
    tenant.razorpay_subscription_id = sub["id"]
    db.commit()

    return CreateSubscriptionResponse(
        subscription_id=sub["id"],
        razorpay_key_id=settings.RAZORPAY_KEY_ID,
        plan_id=settings.RAZORPAY_PLAN_ID,
    )


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    """
    Receives Razorpay webhook events and updates subscription status.
    Set this URL in Razorpay Dashboard → Webhooks.
    """
    body = await request.body()

    # Verify signature
    if not x_razorpay_signature or not razorpay_service.verify_webhook_signature(
        body, x_razorpay_signature
    ):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    event = json.loads(body)
    event_type = event.get("event")
    payload = event.get("payload", {})

    logger.info(f"Razorpay webhook: {event_type}")

    # ── subscription.activated ────────────────────────────────────────────
    if event_type == "subscription.activated":
        sub_id = payload.get("subscription", {}).get("entity", {}).get("id")
        if sub_id:
            tenant = db.query(Tenant).filter(
                Tenant.razorpay_subscription_id == sub_id
            ).first()
            if tenant:
                tenant.subscription_status = "active"
                tenant.subscription_activated_at = datetime.utcnow()
                db.commit()
                logger.info(f"Tenant {tenant.id} subscription activated")

    # ── subscription.charged (renewal) ────────────────────────────────────
    elif event_type == "subscription.charged":
        sub_id = payload.get("subscription", {}).get("entity", {}).get("id")
        if sub_id:
            tenant = db.query(Tenant).filter(
                Tenant.razorpay_subscription_id == sub_id
            ).first()
            if tenant:
                tenant.subscription_status = "active"
                db.commit()

    # ── subscription.halted / cancelled ───────────────────────────────────
    elif event_type in ("subscription.halted", "subscription.cancelled"):
        sub_id = payload.get("subscription", {}).get("entity", {}).get("id")
        if sub_id:
            tenant = db.query(Tenant).filter(
                Tenant.razorpay_subscription_id == sub_id
            ).first()
            if tenant:
                new_status = "past_due" if event_type == "subscription.halted" else "cancelled"
                tenant.subscription_status = new_status
                db.commit()
                logger.info(f"Tenant {tenant.id} subscription {new_status}")

    # ── subscription.completed ────────────────────────────────────────────
    elif event_type == "subscription.completed":
        sub_id = payload.get("subscription", {}).get("entity", {}).get("id")
        if sub_id:
            tenant = db.query(Tenant).filter(
                Tenant.razorpay_subscription_id == sub_id
            ).first()
            if tenant:
                tenant.subscription_status = "expired"
                db.commit()

    return {"status": "ok"}


@router.get("/status")
def billing_status(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    sub_details = None
    if tenant.razorpay_subscription_id:
        try:
            sub_details = razorpay_service.get_subscription(
                tenant.razorpay_subscription_id
            )
        except Exception:
            pass

    return {
        "subscription_status": tenant.subscription_status,
        "trial_ends_at": tenant.trial_ends_at,
        "subscription_activated_at": tenant.subscription_activated_at,
        "razorpay_subscription_id": tenant.razorpay_subscription_id,
        "razorpay_details": sub_details,
    }
