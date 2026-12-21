# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import get_current_user
from backend.models.category import Category
from backend.models.price_history import PriceHistory
from backend.models.product import Product
from backend.models.store import Store
from backend.models.user import User
from backend.schemas.product import (
    PriceHistoryResponse,
    ProductCreate,
    ProductDetailResponse,
    ProductResponse,
    ProductUpdate,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/products", tags=["products"])


# Lists products with optional filters
@router.get("", response_model=list[ProductResponse])
def list_products(
    store_id: int | None = None,
    category_id: int | None = None,
    search: str | None = None,
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Product)

    if not include_inactive:
        query = query.filter(Product.is_active.is_(True))

    if store_id is not None:
        query = query.filter(Product.store_id == store_id)

    if category_id is not None:
        query = query.filter(Product.category_id == category_id)

    if search:
        query = query.filter(Product.name.ilike(f"%{search}%"))

    return query.order_by(Product.name).all()


# Creates a new product
@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    request: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    store = db.query(Store).filter(Store.id == request.store_id).first()

    if not store:
        logger.warning("Product creation failed, store ID %s not found.", request.store_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")

    if request.category_id is not None:
        category = db.query(Category).filter(Category.id == request.category_id).first()

        if not category:
            logger.warning("Product creation failed, category ID %s not found.", request.category_id)
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    existing = (
        db.query(Product)
        .filter(Product.name == request.name, Product.store_id == request.store_id)
        .first()
    )

    if existing:
        logger.warning("Product '%s' already exists at store %s.", request.name, request.store_id)
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Product already exists at this store")

    product = Product(
        name=request.name,
        store_id=request.store_id,
        category_id=request.category_id,
        current_price=request.current_price,
    )
    db.add(product)
    db.commit()
    db.refresh(product)

    logger.info("Product '%s' created at store %s (ID %s).", product.name, request.store_id, product.id)
    return product


# Gets a product's detail with price history
@router.get("/{product_id}", response_model=ProductDetailResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()

    if not product:
        logger.warning("Product ID %s not found.", product_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    store = db.query(Store).filter(Store.id == product.store_id).first()
    category = db.query(Category).filter(Category.id == product.category_id).first() if product.category_id else None

    history = (
        db.query(PriceHistory)
        .filter(PriceHistory.product_id == product_id)
        .order_by(PriceHistory.date_logged.desc())
        .all()
    )

    return ProductDetailResponse(
        id=product.id,
        name=product.name,
        store_id=product.store_id,
        category_id=product.category_id,
        current_price=product.current_price,
        is_active=product.is_active,
        created_at=product.created_at,
        updated_at=product.updated_at,
        store_name=store.name,
        category_name=category.name if category else None,
        price_history=[PriceHistoryResponse.model_validate(ph) for ph in history],
    )


# Updates a product
@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    request: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()

    if not product:
        logger.warning("Product ID %s not found for update.", product_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    if request.name is not None:
        existing = (
            db.query(Product)
            .filter(Product.name == request.name, Product.store_id == product.store_id, Product.id != product_id)
            .first()
        )

        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Product name already exists at this store")

        product.name = request.name

    if request.category_id is not None:
        category = db.query(Category).filter(Category.id == request.category_id).first()

        if not category:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

        product.category_id = request.category_id

    if request.current_price is not None:
        product.current_price = request.current_price

    if request.is_active is not None:
        product.is_active = request.is_active

    db.commit()
    db.refresh(product)

    logger.info("Product '%s' (ID %s) updated.", product.name, product.id)
    return product
