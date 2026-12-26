"""
Follow-Up Scheduler Service
────────────────────────────
Creates follow-up jobs for new leads (day 1, 3, 7).
APScheduler polls and dispatches them at the right time.
"""
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import Lead, FollowUpJob, TenantConfig
import logging

logger = logging.getLogger(__name__)


def _render_template(template: str, name: str, centre_name: str) -> str:
    display_name = name or "there"
    return (
        template
        .replace("{name}", display_name)
        .replace("{centre_name}", centre_name)
    )


def schedule_follow_ups(lead: Lead, config: TenantConfig, db: Session) -> None:
    """
    Create the 3 follow-up job rows for a newly captured lead.
    Called right after a new Lead record is created.
    """
    now = datetime.utcnow()
    centre_name = config.centre_name if config else "our coaching centre"

    templates = {
        1: config.follow_up_day1 if config else "Hi {name}, following up on your inquiry!",
        3: config.follow_up_day3 if config else "Hi {name}, still interested? Book your demo!",
        7: config.follow_up_day7 if config else "Hi {name}, last reminder — seats are filling up!",
    }

    for day, template in templates.items():
        message = _render_template(template, lead.name or "", centre_name)
        job = FollowUpJob(
            tenant_id=lead.tenant_id,
            lead_id=lead.id,
            day_number=day,
            scheduled_at=now + timedelta(days=day),
            message_content=message,
            status="pending",
        )
        db.add(job)

    db.commit()
    logger.info(f"Scheduled 3 follow-up jobs for lead {lead.id}")


def cancel_follow_ups(lead_id: str, db: Session) -> None:
    """
    Cancel all pending follow-ups for a lead (e.g. when they enroll or reply).
    """
    db.query(FollowUpJob).filter(
        FollowUpJob.lead_id == lead_id,
        FollowUpJob.status == "pending",
    ).update({"status": "cancelled"})
    db.commit()
    logger.info(f"Cancelled pending follow-ups for lead {lead_id}")


async def dispatch_pending_follow_ups(db: Session) -> None:
    """
    Called by APScheduler every 15 minutes.
    Finds due follow-up jobs and sends them via WhatsApp.
    """
    from app.config import settings
    from app.services.whatsapp_service import get_whatsapp_service
    from app.models import Tenant

    now = datetime.utcnow()
    due_jobs = (
        db.query(FollowUpJob)
        .filter(
            FollowUpJob.status == "pending",
            FollowUpJob.scheduled_at <= now,
        )
        .all()
    )

    if not due_jobs:
        return

    logger.info(f"Dispatching {len(due_jobs)} follow-up jobs")

    for job in due_jobs:
        try:
            tenant = db.query(Tenant).filter(Tenant.id == job.tenant_id).first()
            if (
                not tenant
                or not tenant.meta_access_token
                or not tenant.meta_phone_number_id
                or not tenant.whatsapp_number
            ):
                job.status = "failed"
                db.commit()
                continue

            # Check subscription is still active
            if tenant.subscription_status not in ("active", "trial"):
                job.status = "cancelled"
                db.commit()
                continue

            lead = job.lead
            if not lead:
                job.status = "failed"
                db.commit()
                continue

            # Re-render with lead's name (may have been updated since scheduling)
            centre_name = tenant.config.centre_name if tenant.config else "our coaching centre"
            message = _render_template(job.message_content, lead.name or "", centre_name)

            wa = get_whatsapp_service(
                tenant.meta_access_token,
                tenant.meta_phone_number_id,
            )
            await wa.send_template(
                lead.phone,
                settings.META_FOLLOWUP_TEMPLATE_NAME,
                settings.META_FOLLOWUP_TEMPLATE_LANGUAGE,
                [centre_name, message],
            )

            job.status = "sent"
            job.sent_at = datetime.utcnow()
            lead.last_message_at = datetime.utcnow()
            db.commit()
            logger.info(f"Sent follow-up job {job.id} to {lead.phone}")

        except Exception as e:
            logger.error(f"Failed to send follow-up job {job.id}: {e}")
            job.status = "failed"
            db.commit()
