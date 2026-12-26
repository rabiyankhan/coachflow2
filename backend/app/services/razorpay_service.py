"""
Razorpay Billing Service
─────────────────────────
Handles subscription creation, webhook event verification,
and subscription lifecycle updates.
"""
import hmac
import hashlib
import razorpay
from app.config import settings

rz_client = razorpay.Client(
    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
)


def create_or_get_customer(email: str, name: str) -> str:
    """
    Create a Razorpay customer (idempotent by email).
    Returns razorpay_customer_id.
    """
    result = rz_client.customer.create({
        "email": email,
        "name": name,
        "fail_existing": "0",   # return existing customer if email already exists
    })
    return result["id"]


def create_subscription(customer_id: str) -> dict:
    """
    Create a Razorpay subscription for the ₹1,000/month plan.
    Returns the full subscription object.
    """
    sub = rz_client.subscription.create({
        "plan_id": settings.RAZORPAY_PLAN_ID,
        "customer_notify": 1,
        "total_count": 12,          # 12 billing cycles (1 year); 0 = infinite
        "quantity": 1,
        "customer_id": customer_id,
        "notify_info": {
            "notify_phone": None,
            "notify_email": None,
        },
    })
    return sub


def verify_webhook_signature(payload_body: bytes, signature: str) -> bool:
    """
    Verify Razorpay webhook HMAC signature.
    """
    expected = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode(),
        payload_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def get_subscription(subscription_id: str) -> dict:
    return rz_client.subscription.fetch(subscription_id)
