from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models import Tenant, Lead, Message
from app.schemas import LeadResponse, LeadUpdateRequest, MessageResponse
from app.dependencies import get_current_tenant
from app.services.followup_service import cancel_follow_ups

router = APIRouter(prefix="/api/leads", tags=["leads"])


@router.get("", response_model=list[LeadResponse])
def list_leads(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    query = db.query(Lead).filter(Lead.tenant_id == tenant.id)

    if status:
        query = query.filter(Lead.status == status)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Lead.name.ilike(pattern)) | (Lead.phone.ilike(pattern))
        )

    return (
        query
        .order_by(Lead.last_message_at.desc().nullslast(), Lead.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/{lead_id}", response_model=LeadResponse)
def get_lead(
    lead_id: str,
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(
        Lead.id == lead_id, Lead.tenant_id == tenant.id
    ).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.patch("/{lead_id}", response_model=LeadResponse)
def update_lead(
    lead_id: str,
    payload: LeadUpdateRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(
        Lead.id == lead_id, Lead.tenant_id == tenant.id
    ).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    update_data = payload.model_dump(exclude_none=True)
    for key, value in update_data.items():
        setattr(lead, key, value)

    # If marked enrolled or cold, cancel pending follow-ups
    if payload.status in ("enrolled", "cold"):
        cancel_follow_ups(lead_id, db)

    db.commit()
    db.refresh(lead)
    return lead


@router.get("/{lead_id}/messages", response_model=list[MessageResponse])
def get_lead_messages(
    lead_id: str,
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(
        Lead.id == lead_id, Lead.tenant_id == tenant.id
    ).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    return (
        db.query(Message)
        .filter(Message.lead_id == lead_id)
        .order_by(Message.created_at)
        .all()
    )


@router.delete("/{lead_id}", status_code=204)
def delete_lead(
    lead_id: str,
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(
        Lead.id == lead_id, Lead.tenant_id == tenant.id
    ).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    cancel_follow_ups(lead_id, db)
    db.delete(lead)
    db.commit()
