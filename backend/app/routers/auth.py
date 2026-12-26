from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Tenant, TenantConfig
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, TenantProfile
from app.utils.security import hash_password, verify_password, create_access_token
from app.dependencies import get_current_tenant
from app.config import settings

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(Tenant).filter(Tenant.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    trial_end = datetime.utcnow() + timedelta(days=settings.TRIAL_DAYS)

    tenant = Tenant(
        email=payload.email,
        password_hash=hash_password(payload.password),
        owner_name=payload.owner_name,
        subscription_status="trial",
        trial_ends_at=trial_end,
    )
    db.add(tenant)
    db.flush()   # get tenant.id before committing

    # Create default config
    config = TenantConfig(tenant_id=tenant.id)
    db.add(config)
    db.commit()
    db.refresh(tenant)

    token = create_access_token(subject=tenant.id)
    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    tenant = db.query(Tenant).filter(Tenant.email == payload.email).first()
    if not tenant or not verify_password(payload.password, tenant.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not tenant.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    token = create_access_token(subject=tenant.id)
    return TokenResponse(access_token=token)


@router.get("/me", response_model=TenantProfile)
def me(tenant: Tenant = Depends(get_current_tenant)):
    return TenantProfile(
        id=tenant.id,
        email=tenant.email,
        owner_name=tenant.owner_name,
        subscription_status=tenant.subscription_status,
        trial_ends_at=tenant.trial_ends_at,
        whatsapp_number=tenant.whatsapp_number,
        meta_connected=bool(tenant.meta_access_token and tenant.meta_phone_number_id),
    )
