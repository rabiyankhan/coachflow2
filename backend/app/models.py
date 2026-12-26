import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Boolean, DateTime, Text,
    Integer, ForeignKey, JSON,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base


def new_uuid() -> str:
    return str(uuid.uuid4())


# ──────────────────────────────────────────────────────────────────────────────
# Tenant  (one row = one coaching centre / SaaS subscriber)
# ──────────────────────────────────────────────────────────────────────────────
class Tenant(Base):
    __tablename__ = "tenants"

    id = Column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    owner_name = Column(String(255), nullable=False)

    # Subscription
    subscription_status = Column(String(50), default="trial")
    # Allowed values: trial | active | past_due | cancelled | expired
    trial_ends_at = Column(DateTime)
    subscription_activated_at = Column(DateTime)

    # Razorpay
    razorpay_customer_id = Column(String(100))
    razorpay_subscription_id = Column(String(100))

    # Meta WhatsApp Cloud API credentials — one set per tenant
    meta_access_token = Column(String(2048))
    meta_phone_number_id = Column(String(64), unique=True, index=True)
    meta_waba_id = Column(String(64))
    whatsapp_number = Column(String(20))   # Meta display number, e.g. "+91 98765 43210"

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    config = relationship("TenantConfig", back_populates="tenant", uselist=False)
    leads = relationship("Lead", back_populates="tenant")


# ──────────────────────────────────────────────────────────────────────────────
# TenantConfig  (bot settings the owner fills in on the dashboard)
# ──────────────────────────────────────────────────────────────────────────────
class TenantConfig(Base):
    __tablename__ = "tenant_configs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    tenant_id = Column(
        UUID(as_uuid=False), ForeignKey("tenants.id"),
        unique=True, nullable=False
    )

    centre_name = Column(String(255), default="Our Coaching Centre")
    tagline = Column(String(500), default="")
    address = Column(Text, default="")
    phone_display = Column(String(20), default="")
    website = Column(String(255), default="")

    # JSON arrays ──────────────────────────────────────────────────────────────
    # courses: [{name, fee_monthly, fee_annual, duration, description}]
    courses = Column(JSON, default=list)
    # batch_timings: [{name, days, time, seats_available}]
    batch_timings = Column(JSON, default=list)
    # custom_faqs: [{question, answer}]
    custom_faqs = Column(JSON, default=list)

    # Bot messages
    greeting_message = Column(
        Text,
        default=(
            "Hi! 👋 Welcome to {centre_name}. I'm your virtual assistant.\n\n"
            "You can ask me about:\n"
            "📚 Courses & Fees\n"
            "🕐 Batch Timings\n"
            "🎓 Demo Classes\n\n"
            "How can I help you today?"
        ),
    )
    demo_class_info = Column(
        Text,
        default="We offer FREE demo classes! Reply 'DEMO' and we'll book you a slot right away. 🎉",
    )

    # Follow-up templates (support {name} placeholder)
    follow_up_day1 = Column(
        Text,
        default=(
            "Hi {name}! 😊 Just checking in on your inquiry at {centre_name}.\n"
            "Would you like to book a FREE demo class? Seats are limited!\n"
            "Reply YES to confirm your slot. 🎓"
        ),
    )
    follow_up_day3 = Column(
        Text,
        default=(
            "Hello {name}! Our next batch at {centre_name} is filling up fast. 🏃\n"
            "Don't miss your chance — book your FREE demo today!\n"
            "Reply DEMO to get started."
        ),
    )
    follow_up_day7 = Column(
        Text,
        default=(
            "Hi {name}! Final reminder from {centre_name}. 📣\n"
            "We still have a spot reserved for you.\n"
            "Reply now or call us directly — we'd love to have you join us! 📚"
        ),
    )

    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tenant = relationship("Tenant", back_populates="config")


# ──────────────────────────────────────────────────────────────────────────────
# Lead  (each prospective student who messaged the WhatsApp number)
# ──────────────────────────────────────────────────────────────────────────────
class Lead(Base):
    __tablename__ = "leads"

    id = Column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    tenant_id = Column(
        UUID(as_uuid=False), ForeignKey("tenants.id"),
        nullable=False, index=True
    )

    name = Column(String(255))
    phone = Column(String(20), nullable=False)   # WA number with country code
    course_interest = Column(String(255))
    status = Column(String(50), default="new")
    # Values: new | follow_up | demo_scheduled | enrolled | cold

    notes = Column(Text, default="")
    last_message_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tenant = relationship("Tenant", back_populates="leads")
    messages = relationship(
        "Message", back_populates="lead",
        order_by="Message.created_at"
    )
    follow_up_jobs = relationship("FollowUpJob", back_populates="lead")


# ──────────────────────────────────────────────────────────────────────────────
# Message  (every inbound / outbound WhatsApp message)
# ──────────────────────────────────────────────────────────────────────────────
class Message(Base):
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    tenant_id = Column(UUID(as_uuid=False), ForeignKey("tenants.id"), nullable=False)
    lead_id = Column(UUID(as_uuid=False), ForeignKey("leads.id"), nullable=True)

    direction = Column(String(10), nullable=False)   # inbound | outbound
    content = Column(Text, nullable=False)
    wa_message_id = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)

    lead = relationship("Lead", back_populates="messages")


# ──────────────────────────────────────────────────────────────────────────────
# FollowUpJob  (scheduled follow-up messages per lead)
# ──────────────────────────────────────────────────────────────────────────────
class FollowUpJob(Base):
    __tablename__ = "follow_up_jobs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=new_uuid)
    tenant_id = Column(UUID(as_uuid=False), ForeignKey("tenants.id"), nullable=False)
    lead_id = Column(UUID(as_uuid=False), ForeignKey("leads.id"), nullable=False)

    day_number = Column(Integer, nullable=False)      # 1, 3, or 7
    scheduled_at = Column(DateTime, nullable=False)
    sent_at = Column(DateTime)
    message_content = Column(Text, nullable=False)
    status = Column(String(20), default="pending")
    # Values: pending | sent | cancelled | failed

    created_at = Column(DateTime, default=datetime.utcnow)

    lead = relationship("Lead", back_populates="follow_up_jobs")
