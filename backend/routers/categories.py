# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import get_current_user, require_admin
from backend.models.category import Category
from backend.models.product import Product
from backend.models.user import User
from backend.schemas.category import CategoryCreate, CategoryResponse, CategoryUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/categories", tags=["categories"])


# Lists all categories ordered by display_order
@router.get("", response_model=list[CategoryResponse])
def list_categories(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(Category).order_by(Category.display_order, Category.name).all()


# Creates a new category
@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    request: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db.query(Category).filter(Category.name == request.name).first():
        logger.warning("Attempt to create category with duplicate name '%s'.", request.name)
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category name already exists")

    if request.display_order is not None and request.display_order > 0:
        order = request.display_order

    else:
        from sqlalchemy import func
        
        max_order = db.query(func.max(Category.display_order)).scalar() or 0
        order = max_order + 1

    category = Category(name=request.name, display_order=order)
    db.add(category)
    db.commit()
    db.refresh(category)

    logger.info("Category '%s' created (ID %s, order %s).", category.name, category.id, category.display_order)
    return category


# Updates a category's name or display order
@router.patch("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    request: CategoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    category = db.query(Category).filter(Category.id == category_id).first()

    if not category:
        logger.warning("Category ID %s not found.", category_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    if request.name is not None:
        existing = db.query(Category).filter(Category.name == request.name, Category.id != category_id).first()

        if existing:
            logger.warning("Attempt to rename category to duplicate name '%s'.", request.name)
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category name already exists")

        category.name = request.name

    if request.display_order is not None:
        category.display_order = request.display_order

    db.commit()
    db.refresh(category)

    logger.info("Category '%s' (ID %s) updated.", category.name, category.id)
    return category


# Deletes a category if no products reference it
@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    category = db.query(Category).filter(Category.id == category_id).first()

    if not category:
        logger.warning("Category ID %s not found for deletion.", category_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    product_count = db.query(Product).filter(Product.category_id == category_id).count()

    if product_count > 0:
        logger.warning("Cannot delete category %s, %s products reference it.", category_id, product_count)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete category with {product_count} associated products",
        )

    deleted_order = category.display_order
    category_name = category.name
    db.delete(category)
    db.flush()

    later = (
        db.query(Category)
        .filter(Category.display_order > deleted_order)
        .order_by(Category.display_order)
        .all()
    )

    for cat in later:
        cat.display_order -= 1

    db.commit()
    logger.info("Category '%s' (ID %s) deleted, reordered %s remaining.", category_name, category_id, len(later))
