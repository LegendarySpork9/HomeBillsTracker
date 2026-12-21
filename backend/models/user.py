# Load libraries
from datetime import datetime, timezone

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(150), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="resident")
    property_id: Mapped[int] = mapped_column(ForeignKey("properties.id"))
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    property: Mapped["Property"] = relationship(back_populates="users")
    favourite_items: Mapped[list["FavouriteItem"]] = relationship(back_populates="user")
    created_lists: Mapped[list["ShoppingList"]] = relationship(
        foreign_keys="ShoppingList.created_by", back_populates="creator"
    )

