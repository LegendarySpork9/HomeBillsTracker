# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import require_admin
from backend.models.bill_type import BillType
from backend.models.setting import Setting
from backend.models.user import User
from backend.schemas.setting import SettingResponse, SettingUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/settings", tags=["settings"])


# Lists all settings for the current property
@router.get("", response_model=list[SettingResponse])
def list_settings(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return db.query(Setting).filter(Setting.property_id == admin.property_id).all()


# Gets a single setting by key
@router.get("/{key}", response_model=SettingResponse)
def get_setting(
    key: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    setting = db.query(Setting).filter(
        Setting.property_id == admin.property_id,
        Setting.key == key,
    ).first()

    if not setting:
        logger.warning("Setting '%s' not found.", key)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Setting not found")

    return setting


# Updates a setting value by key
@router.put("/{key}", response_model=SettingResponse)
def update_setting(
    key: str,
    request: SettingUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    setting = db.query(Setting).filter(
        Setting.property_id == admin.property_id,
        Setting.key == key,
    ).first()

    if not setting:
        logger.warning("Setting '%s' not found for update.", key)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Setting not found")

    setting.value = request.value
    db.commit()
    db.refresh(setting)

    logger.info("Setting '%s' updated to '%s'.", key, request.value)
    return setting


class BillTypeResponse(BaseModel):
    id: int
    name: str
    slug: str
    is_enabled: bool

    model_config = {"from_attributes": True}


class BillTypeToggle(BaseModel):
    is_enabled: bool


# Lists all bill types
@router.get("/bill-types/all", response_model=list[BillTypeResponse])
def list_bill_types(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return db.query(BillType).all()


# Toggles a bill type's enabled state
@router.patch("/bill-types/{bill_type_id}", response_model=BillTypeResponse)
def toggle_bill_type(
    bill_type_id: int,
    request: BillTypeToggle,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    bt = db.query(BillType).filter(BillType.id == bill_type_id).first()

    if not bt:
        logger.warning("Bill type ID %s not found.", bill_type_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill type not found")

    bt.is_enabled = request.is_enabled
    db.commit()
    db.refresh(bt)

    logger.info("Bill type '%s' %s.", bt.name, "enabled" if bt.is_enabled else "disabled")
    return bt

