# Load libraries
from datetime import datetime

from pydantic import BaseModel


class StoreCreate(BaseModel):
    name: str


class StoreUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None


class StoreResponse(BaseModel):
    id: int
    name: str
    is_preseeded: bool
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
