import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Tenant, TenantConfig
from app.schemas import (
    TenantConfigRequest, TenantConfigResponse,
    ConnectMetaWhatsAppRequest, TenantProfile,
)
from app.dependencies import get_current_tenant
from app.services.whatsapp_service import get_whatsapp_service

router = APIRouter(prefix="/api/setup", tags=["setup"])


@router.get("/config", response_model=TenantConfigResponse)
def get_config(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    config = db.query(TenantConfig).filter(
        TenantConfig.tenant_id == tenant.id
    ).first()
    if not config:
        config = TenantConfig(tenant_id=tenant.id)
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.put("/config", response_model=TenantConfigResponse)
def update_config(
    payload: TenantConfigRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    config = db.query(TenantConfig).filter(
        TenantConfig.tenant_id == tenant.id
    ).first()
    if not config:
        config = TenantConfig(tenant_id=tenant.id)
        db.add(config)

    # Update only provided fields
    update_data = payload.model_dump(exclude_none=True)
    for key, value in update_data.items():
        if hasattr(config, key):
            # Coerce list of Pydantic models → plain dicts for JSON column
            if isinstance(value, list):
                value = [
                    item.model_dump() if hasattr(item, "model_dump") else item
                    for item in value
                ]
            setattr(config, key, value)

    db.commit()
    db.refresh(config)
    return config


@router.post("/connect-whatsapp", response_model=TenantProfile)
async def connect_whatsapp(
    payload: ConnectMetaWhatsAppRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    """
    Validate the Meta credentials, subscribe the app to the WABA,
    and save the tenant's Cloud API credentials.
    """
    wa = get_whatsapp_service(payload.access_token, payload.phone_number_id)
    try:
        number_details = await wa.verify_credentials()
        await wa.subscribe_app(payload.waba_id)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Meta rejected the WhatsApp credentials or subscription: {exc.response.text}",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not reach Meta to connect WhatsApp: {exc}",
        ) from exc

    display_phone_number = number_details.get("display_phone_number")
    if not display_phone_number:
        raise HTTPException(
            status_code=400,
            detail="Meta did not return a display phone number for this phone-number ID.",
        )

    tenant.meta_access_token = payload.access_token
    tenant.meta_phone_number_id = payload.phone_number_id
    tenant.meta_waba_id = payload.waba_id
    tenant.whatsapp_number = display_phone_number
    db.commit()
    db.refresh(tenant)

    return TenantProfile(
        id=tenant.id,
        email=tenant.email,
        owner_name=tenant.owner_name,
        subscription_status=tenant.subscription_status,
        trial_ends_at=tenant.trial_ends_at,
        whatsapp_number=tenant.whatsapp_number,
        meta_connected=True,
    )


@router.delete("/disconnect-whatsapp", response_model=TenantProfile)
def disconnect_whatsapp(
    tenant: Tenant = Depends(get_current_tenant),
    db: Session = Depends(get_db),
):
    tenant.meta_access_token = None
    tenant.meta_phone_number_id = None
    tenant.meta_waba_id = None
    tenant.whatsapp_number = None
    db.commit()
    db.refresh(tenant)
    return TenantProfile(
        id=tenant.id,
        email=tenant.email,
        owner_name=tenant.owner_name,
        subscription_status=tenant.subscription_status,
        trial_ends_at=tenant.trial_ends_at,
        whatsapp_number=None,
        meta_connected=False,
    )
