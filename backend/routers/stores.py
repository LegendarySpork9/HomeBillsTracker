# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import get_current_user, require_admin
from backend.models.product import Product
from backend.models.shopping_list import ShoppingList
from backend.models.store import Store
from backend.models.user import User
from backend.schemas.store import StoreCreate, StoreResponse, StoreUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/stores", tags=["stores"])


# Lists all active stores, or all stores for admins
@router.get("", response_model=list[StoreResponse])
def list_stores(
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Store)

    if not include_inactive or current_user.role != "admin":
        query = query.filter(Store.is_active.is_(True))

    return query.order_by(Store.name).all()


# Creates a new store
@router.post("", response_model=StoreResponse, status_code=status.HTTP_201_CREATED)
def create_store(
    request: StoreCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db.query(Store).filter(Store.name == request.name).first():
        logger.warning("Attempt to create store with duplicate name '%s'.", request.name)
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Store name already exists")

    store = Store(name=request.name)
    db.add(store)
    db.commit()
    db.refresh(store)

    logger.info("Store '%s' created (ID %s).", store.name, store.id)
    return store


# Updates a store's name or active status
@router.patch("/{store_id}", response_model=StoreResponse)
def update_store(
    store_id: int,
    request: StoreUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    store = db.query(Store).filter(Store.id == store_id).first()

    if not store:
        logger.warning("Store ID %s not found.", store_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")

    if request.name is not None:
        existing = db.query(Store).filter(Store.name == request.name, Store.id != store_id).first()

        if existing:
            logger.warning("Attempt to rename store to duplicate name '%s'.", request.name)
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Store name already exists")

        store.name = request.name

    if request.is_active is not None:
        store.is_active = request.is_active

    db.commit()
    db.refresh(store)

    logger.info("Store '%s' (ID %s) updated.", store.name, store.id)
    return store


# Deletes a non-preseeded store with no associated products or shopping lists
@router.delete("/{store_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_store(
    store_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    store = db.query(Store).filter(Store.id == store_id).first()

    if not store:
        logger.warning("Store ID %s not found for deletion.", store_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")

    if store.is_preseeded:
        logger.warning("Attempt to delete pre-seeded store '%s'.", store.name)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Cannot delete a pre-seeded store")

    product_count = db.query(Product).filter(Product.store_id == store_id).count()

    if product_count > 0:
        logger.warning("Cannot delete store %s, %s products reference it.", store_id, product_count)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete store with {product_count} associated products",
        )

    list_count = db.query(ShoppingList).filter(ShoppingList.store_id == store_id).count()

    if list_count > 0:
        logger.warning("Cannot delete store %s, %s shopping lists reference it.", store_id, list_count)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete store with {list_count} associated shopping lists",
        )

    store_name = store.name
    db.delete(store)
    db.commit()
    logger.info("Store '%s' (ID %s) deleted.", store_name, store_id)
