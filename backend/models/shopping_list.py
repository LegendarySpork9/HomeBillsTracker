# Load libraries
from datetime import datetime, timezone

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database import Base


class ShoppingList(Base):
    __tablename__ = "shopping_lists"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    store_id: Mapped[int] = mapped_column(ForeignKey("stores.id"))
    status: Mapped[str] = mapped_column(String(20), default="draft")
    list_organisation: Mapped[str] = mapped_column(String(30), default="grouped_by_category")
    created_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    last_modified_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    store: Mapped["Store"] = relationship(back_populates="shopping_lists")
    creator: Mapped["User"] = relationship(foreign_keys=[created_by], back_populates="created_lists")
    modifier: Mapped["User"] = relationship(foreign_keys=[last_modified_by])
    items: Mapped[list["ShoppingListItem"]] = relationship(
        back_populates="shopping_list", cascade="all, delete-orphan"
    )
