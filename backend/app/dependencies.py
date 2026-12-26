from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Tenant
from app.utils.security import decode_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_current_tenant(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Tenant:
    """Validate JWT and return the active Tenant row."""
    tenant_id = decode_token(token)
    if not tenant_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    tenant = db.query(Tenant).filter(
        Tenant.id == tenant_id, Tenant.is_active == True  # noqa: E712
    ).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


def require_active_subscription(tenant: Tenant = Depends(get_current_tenant)) -> Tenant:
    """Block access if subscription is expired or cancelled."""
    from datetime import datetime

    if tenant.subscription_status == "trial":
        if tenant.trial_ends_at and tenant.trial_ends_at < datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail="Trial expired. Please subscribe to continue.",
            )
    elif tenant.subscription_status not in ("active",):
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"Subscription status: {tenant.subscription_status}. Please renew.",
        )
    return tenant
