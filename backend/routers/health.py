# Load libraries
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import get_current_user
from backend.models.user import User
from backend.schemas.health import HealthResponse
from backend.services.health_service import get_health

router = APIRouter(prefix="/api/health", tags=["health"])


# Returns the system health status
@router.get("", response_model=HealthResponse)
def health_check(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return get_health(db)
