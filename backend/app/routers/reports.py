from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Tenant, Lead, FollowUpJob
from app.schemas import WeeklyReport
from app.dependencies import get_current_tenant

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/weekly", response_model=WeeklyReport)
def weekly_report(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    """Returns a stats summary for the last 7 days."""
    now = datetime.utcnow()
    week_start = now - timedelta(days=7)

    # All leads ever
    total_leads = db.query(func.count(Lead.id)).filter(
        Lead.tenant_id == tenant.id
    ).scalar() or 0

    # New leads this week
    new_leads = db.query(func.count(Lead.id)).filter(
        Lead.tenant_id == tenant.id,
        Lead.created_at >= week_start,
    ).scalar() or 0

    # Follow-ups sent this week
    follow_ups_sent = db.query(func.count(FollowUpJob.id)).filter(
        FollowUpJob.tenant_id == tenant.id,
        FollowUpJob.status == "sent",
        FollowUpJob.sent_at >= week_start,
    ).scalar() or 0

    # Demos scheduled
    demos_scheduled = db.query(func.count(Lead.id)).filter(
        Lead.tenant_id == tenant.id,
        Lead.status == "demo_scheduled",
    ).scalar() or 0

    # Enrolled
    enrolled = db.query(func.count(Lead.id)).filter(
        Lead.tenant_id == tenant.id,
        Lead.status == "enrolled",
    ).scalar() or 0

    # Full status breakdown
    statuses = ["new", "follow_up", "demo_scheduled", "enrolled", "cold"]
    breakdown = {}
    for s in statuses:
        count = db.query(func.count(Lead.id)).filter(
            Lead.tenant_id == tenant.id,
            Lead.status == s,
        ).scalar() or 0
        breakdown[s] = count

    return WeeklyReport(
        week_start=week_start.strftime("%Y-%m-%d"),
        week_end=now.strftime("%Y-%m-%d"),
        total_leads=total_leads,
        new_leads=new_leads,
        follow_ups_sent=follow_ups_sent,
        demos_scheduled=demos_scheduled,
        enrolled=enrolled,
        status_breakdown=breakdown,
    )


@router.get("/dashboard-stats")
def dashboard_stats(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    """Quick stats for the dashboard header cards."""
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = now - timedelta(days=7)

    return {
        "total_leads": db.query(func.count(Lead.id)).filter(
            Lead.tenant_id == tenant.id
        ).scalar() or 0,

        "leads_today": db.query(func.count(Lead.id)).filter(
            Lead.tenant_id == tenant.id,
            Lead.created_at >= today_start,
        ).scalar() or 0,

        "leads_this_week": db.query(func.count(Lead.id)).filter(
            Lead.tenant_id == tenant.id,
            Lead.created_at >= week_start,
        ).scalar() or 0,

        "active_follow_ups": db.query(func.count(FollowUpJob.id)).filter(
            FollowUpJob.tenant_id == tenant.id,
            FollowUpJob.status == "pending",
        ).scalar() or 0,

        "enrolled_total": db.query(func.count(Lead.id)).filter(
            Lead.tenant_id == tenant.id,
            Lead.status == "enrolled",
        ).scalar() or 0,
    }
