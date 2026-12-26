"""
CoachFlow API — main.py
────────────────────────
FastAPI application with:
  • CORS configured for the Next.js frontend
  • All routers registered
  • APScheduler running the follow-up dispatcher every 15 minutes
  • PostgreSQL tables auto-created on startup
"""
import logging
from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import create_tables, SessionLocal

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)

# ── APScheduler ────────────────────────────────────────────────────────────────
scheduler = AsyncIOScheduler()


async def _run_followups():
    """Scheduled job: dispatch pending follow-up messages."""
    from app.services.followup_service import dispatch_pending_follow_ups

    db = SessionLocal()
    try:
        await dispatch_pending_follow_ups(db)
    finally:
        db.close()


# ── Lifespan ───────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting CoachFlow API…")
    create_tables()
    scheduler.add_job(_run_followups, "interval", minutes=15, id="followup_dispatch")
    scheduler.start()
    logger.info("Scheduler started — follow-ups will run every 15 minutes")
    yield
    # Shutdown
    scheduler.shutdown(wait=False)
    logger.info("CoachFlow API shut down")


# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="CoachFlow API",
    description="WhatsApp Lead Automation for Indian Coaching Centres",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────
from app.routers import auth, webhook, setup, leads, billing, reports  # noqa: E402

app.include_router(auth.router)
app.include_router(webhook.router)
app.include_router(setup.router)
app.include_router(leads.router)
app.include_router(billing.router)
app.include_router(reports.router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "CoachFlow API"}
