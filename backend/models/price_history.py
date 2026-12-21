# Load libraries
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import ForeignKey, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database import Base


class PriceHistory(Base):
    __tablename__ = "price_history"

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    date_logged: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))

    product: Mapped["Product"] = relationship(back_populates="price_history")
