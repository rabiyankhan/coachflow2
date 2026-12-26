from __future__ import annotations
from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, EmailStr, Field


# ──────────────────────────────────────────────────────────────────────────────
# Auth
# ──────────────────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    owner_name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ──────────────────────────────────────────────────────────────────────────────
# Tenant / Profile
# ──────────────────────────────────────────────────────────────────────────────
class TenantProfile(BaseModel):
    id: str
    email: str
    owner_name: str
    subscription_status: str
    trial_ends_at: Optional[datetime]
    whatsapp_number: Optional[str]
    meta_connected: bool

    class Config:
        from_attributes = True


class ConnectMetaWhatsAppRequest(BaseModel):
    access_token: str
    phone_number_id: str = Field(pattern=r"^\d+$")
    waba_id: str = Field(pattern=r"^\d+$")


# ──────────────────────────────────────────────────────────────────────────────
# Tenant Config
# ──────────────────────────────────────────────────────────────────────────────
class CourseItem(BaseModel):
    name: str
    fee_monthly: Optional[str] = None
    fee_annual: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None


class BatchTimingItem(BaseModel):
    name: str
    days: str          # e.g. "Mon, Wed, Fri"
    time: str          # e.g. "6:00 PM – 7:30 PM"
    seats_available: Optional[int] = None


class FaqItem(BaseModel):
    question: str
    answer: str


class TenantConfigRequest(BaseModel):
    centre_name: Optional[str] = None
    tagline: Optional[str] = None
    address: Optional[str] = None
    phone_display: Optional[str] = None
    website: Optional[str] = None
    courses: Optional[list[CourseItem]] = None
    batch_timings: Optional[list[BatchTimingItem]] = None
    custom_faqs: Optional[list[FaqItem]] = None
    greeting_message: Optional[str] = None
    demo_class_info: Optional[str] = None
    follow_up_day1: Optional[str] = None
    follow_up_day3: Optional[str] = None
    follow_up_day7: Optional[str] = None


class TenantConfigResponse(BaseModel):
    centre_name: str
    tagline: str
    address: str
    phone_display: str
    website: str
    courses: list[Any]
    batch_timings: list[Any]
    custom_faqs: list[Any]
    greeting_message: str
    demo_class_info: str
    follow_up_day1: str
    follow_up_day3: str
    follow_up_day7: str
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────────────────────
# Leads
# ──────────────────────────────────────────────────────────────────────────────
class LeadResponse(BaseModel):
    id: str
    name: Optional[str]
    phone: str
    course_interest: Optional[str]
    status: str
    notes: str
    last_message_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class LeadUpdateRequest(BaseModel):
    status: Optional[str] = None
    name: Optional[str] = None
    course_interest: Optional[str] = None
    notes: Optional[str] = None


class MessageResponse(BaseModel):
    id: str
    direction: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────────────────────
# Billing
# ──────────────────────────────────────────────────────────────────────────────
class CreateSubscriptionResponse(BaseModel):
    subscription_id: str
    razorpay_key_id: str
    plan_id: str


# ──────────────────────────────────────────────────────────────────────────────
# Reports
# ──────────────────────────────────────────────────────────────────────────────
class WeeklyReport(BaseModel):
    week_start: str
    week_end: str
    total_leads: int
    new_leads: int
    follow_ups_sent: int
    demos_scheduled: int
    enrolled: int
    status_breakdown: dict[str, int]
