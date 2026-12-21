# Load libraries
from datetime import datetime

from pydantic import BaseModel


class FavouriteCreate(BaseModel):
    product_id: int
    typical_quantity: int = 1


class FavouriteUpdate(BaseModel):
    typical_quantity: int


class FavouriteResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    store_name: str
    category_name: str | None
    typical_quantity: int
    created_at: datetime

    model_config = {"from_attributes": True}
