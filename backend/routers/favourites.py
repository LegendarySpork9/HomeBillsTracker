# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import get_current_user
from backend.models.favourite_item import FavouriteItem
from backend.models.product import Product
from backend.models.user import User
from backend.schemas.favourite import FavouriteCreate, FavouriteResponse, FavouriteUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/favourites", tags=["favourites"])


# Builds a FavouriteResponse from a FavouriteItem model
def _build_favourite_response(fav: FavouriteItem) -> FavouriteResponse:
    return FavouriteResponse(
        id=fav.id,
        product_id=fav.product_id,
        product_name=fav.product.name,
        store_name=fav.product.store.name,
        category_name=fav.product.category.name if fav.product.category else None,
        typical_quantity=fav.typical_quantity,
        created_at=fav.created_at,
    )


# Lists the current user's favourite items
@router.get("", response_model=list[FavouriteResponse])
def list_favourites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    favourites = (
        db.query(FavouriteItem)
        .filter(FavouriteItem.user_id == current_user.id)
        .all()
    )

    return [_build_favourite_response(fav) for fav in favourites]


# Adds a product to the user's favourites
@router.post("", response_model=FavouriteResponse, status_code=status.HTTP_201_CREATED)
def add_favourite(
    request: FavouriteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == request.product_id, Product.is_active.is_(True)).first()

    if not product:
        logger.warning("Favourite add failed, product ID %s not found or inactive.", request.product_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")

    existing = (
        db.query(FavouriteItem)
        .filter(FavouriteItem.user_id == current_user.id, FavouriteItem.product_id == request.product_id)
        .first()
    )

    if existing:
        logger.warning("User '%s' attempted to add duplicate favourite for product ID %s.", current_user.username, request.product_id)
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Product is already a favourite")

    fav = FavouriteItem(
        user_id=current_user.id,
        product_id=request.product_id,
        typical_quantity=request.typical_quantity,
    )
    db.add(fav)
    db.commit()
    db.refresh(fav)

    logger.info("User '%s' added '%s' to favourites (ID %s).", current_user.username, product.name, fav.id)
    return _build_favourite_response(fav)


# Updates a favourite's typical quantity
@router.patch("/{favourite_id}", response_model=FavouriteResponse)
def update_favourite(
    favourite_id: int,
    request: FavouriteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fav = (
        db.query(FavouriteItem)
        .filter(FavouriteItem.id == favourite_id, FavouriteItem.user_id == current_user.id)
        .first()
    )

    if not fav:
        logger.warning("Favourite ID %s not found for user '%s'.", favourite_id, current_user.username)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Favourite not found")

    fav.typical_quantity = request.typical_quantity
    db.commit()
    db.refresh(fav)

    logger.info("Favourite ID %s updated (qty %s) by user '%s'.", favourite_id, request.typical_quantity, current_user.username)
    return _build_favourite_response(fav)


# Removes a product from the user's favourites
@router.delete("/{favourite_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_favourite(
    favourite_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fav = (
        db.query(FavouriteItem)
        .filter(FavouriteItem.id == favourite_id, FavouriteItem.user_id == current_user.id)
        .first()
    )

    if not fav:
        logger.warning("Favourite ID %s not found for deletion by user '%s'.", favourite_id, current_user.username)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Favourite not found")

    product_name = fav.product.name
    db.delete(fav)
    db.commit()
    logger.info("User '%s' removed '%s' from favourites (ID %s).", current_user.username, product_name, favourite_id)
