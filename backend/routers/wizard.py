# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.bill_type import BillType
from backend.models.property import Property
from backend.models.setting import Setting
from backend.models.store import Store
from backend.models.user import User
from backend.schemas.wizard import WizardCompleteRequest, WizardStatusResponse
from backend.services.auth_service import hash_password

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/wizard", tags=["wizard"])


# Checks if the initial setup has been completed
def _is_setup_complete(db: Session) -> bool:
    return db.query(User).filter(User.role == "admin").first() is not None


# Returns whether the setup wizard has been completed
@router.get("/status", response_model=WizardStatusResponse)
def wizard_status(db: Session = Depends(get_db)):
    return WizardStatusResponse(complete=_is_setup_complete(db))


# Gets the list of available stores for the wizard
@router.get("/stores")
def wizard_stores(db: Session = Depends(get_db)):
    if _is_setup_complete(db):
        logger.warning("Wizard stores requested after setup is already complete.")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Setup already complete")

    stores = db.query(Store).all()

    return [{"id": s.id, "name": s.name, "is_preseeded": s.is_preseeded} for s in stores]


# Gets the list of available bill types for the wizard
@router.get("/bill-types")
def wizard_bill_types(db: Session = Depends(get_db)):
    if _is_setup_complete(db):
        logger.warning("Wizard bill types requested after setup is already complete.")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Setup already complete")

    bill_types = db.query(BillType).all()

    return [{"id": bt.id, "name": bt.name, "slug": bt.slug} for bt in bill_types]


# Completes the setup wizard and creates all initial records
@router.post("/complete", status_code=status.HTTP_201_CREATED)
def wizard_complete(request: WizardCompleteRequest, db: Session = Depends(get_db)):
    if _is_setup_complete(db):
        logger.warning("Wizard complete requested after setup is already complete.")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Setup already complete")

    prop = Property(name=request.property_name, type=request.property_type)
    db.add(prop)
    db.flush()

    admin = User(
        username=request.admin_username,
        password_hash=hash_password(request.admin_password),
        role="admin",
        property_id=prop.id,
    )
    db.add(admin)

    for key, value in [
        ("currency", request.currency),
        ("backup_location", request.backup_location),
    ]:
        db.add(Setting(property_id=prop.id, key=key, value=value))

    db.query(Store).filter(Store.id.in_(request.selected_store_ids)).update(
        {"is_active": True}, synchronize_session="fetch"
    )
    db.query(Store).filter(~Store.id.in_(request.selected_store_ids)).update(
        {"is_active": False}, synchronize_session="fetch"
    )

    db.query(BillType).filter(BillType.id.in_(request.selected_bill_type_ids)).update(
        {"is_enabled": True}, synchronize_session="fetch"
    )
    db.query(BillType).filter(~BillType.id.in_(request.selected_bill_type_ids)).update(
        {"is_enabled": False}, synchronize_session="fetch"
    )

    db.commit()

    logger.info(
        "Setup wizard completed: property '%s', admin user '%s', %s stores selected, %s bill types enabled.",
        request.property_name, request.admin_username,
        len(request.selected_store_ids), len(request.selected_bill_type_ids),
    )
    return {"message": "Setup complete"}

