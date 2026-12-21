# Load libraries
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class ShoppingListCreate(BaseModel):
    name: str
    store_id: int
    list_organisation: str = "grouped_by_category"


class ShoppingListUpdate(BaseModel):
    name: str | None = None
    list_organisation: str | None = None


class ShoppingListItemCreate(BaseModel):
    product_id: int
    quantity: int = 1


class ShoppingListItemUpdate(BaseModel):
    quantity: int | None = None
    checked_off: bool | None = None
    display_order: int | None = None


class ShoppingListItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    category_name: str | None
    category_id: int | None
    quantity: int
    estimated_price: Decimal | None
    checked_off: bool
    display_order: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ShoppingListResponse(BaseModel):
    id: int
    name: str
    store_id: int
    store_name: str
    status: str
    list_organisation: str
    created_by: int
    created_by_username: str
    last_modified_by: int
    item_count: int
    estimated_total: Decimal | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ShoppingListDetail(BaseModel):
    id: int
    name: str
    store_id: int
    store_name: str
    status: str
    list_organisation: str
    created_by: int
    created_by_username: str
    last_modified_by: int
    items: list[ShoppingListItemResponse]
    estimated_total: Decimal | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BatchCheckItem(BaseModel):
    item_id: int
    checked_off: bool


class BatchCheckRequest(BaseModel):
    items: list[BatchCheckItem]


class FromFavouritesRequest(BaseModel):
    name: str
    store_id: int
    list_organisation: str = "grouped_by_category"
