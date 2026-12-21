# Load libraries
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class ProductCreate(BaseModel):
    name: str
    store_id: int
    category_id: int | None = None
    current_price: Decimal | None = None


class ProductUpdate(BaseModel):
    name: str | None = None
    category_id: int | None = None
    current_price: Decimal | None = None
    is_active: bool | None = None


class ProductResponse(BaseModel):
    id: int
    name: str
    store_id: int
    category_id: int | None
    current_price: Decimal | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PriceHistoryResponse(BaseModel):
    id: int
    price: Decimal
    date_logged: datetime

    model_config = {"from_attributes": True}


class ProductDetailResponse(ProductResponse):
    store_name: str
    category_name: str | None
    price_history: list[PriceHistoryResponse]
