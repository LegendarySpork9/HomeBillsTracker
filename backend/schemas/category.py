# Load libraries
from datetime import datetime

from pydantic import BaseModel


class CategoryCreate(BaseModel):
    name: str
    display_order: int = 0


class CategoryUpdate(BaseModel):
    name: str | None = None
    display_order: int | None = None


class CategoryResponse(BaseModel):
    id: int
    name: str
    display_order: int
    is_preseeded: bool
    created_at: datetime

    model_config = {"from_attributes": True}
