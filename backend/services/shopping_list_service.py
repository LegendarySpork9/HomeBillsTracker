# Load libraries
import logging
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from backend.models.favourite_item import FavouriteItem
from backend.models.product import Product
from backend.models.shopping_list import ShoppingList
from backend.models.shopping_list_item import ShoppingListItem

logger = logging.getLogger(__name__)

VALID_TRANSITIONS = {
    "draft": "active",
    "active": "purchased",
    "purchased": "archived",
}

VALID_ORGANISATIONS = {"grouped_by_category", "manual", "ungrouped"}


# Transitions a shopping list to the next valid status
def transition_status(shopping_list: ShoppingList, target_status: str, user_id: int) -> None:
    allowed = VALID_TRANSITIONS.get(shopping_list.status)

    if allowed != target_status:
        logger.warning(
            "Invalid transition from '%s' to '%s' for list %s.",
            shopping_list.status, target_status, shopping_list.id,
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot transition from '{shopping_list.status}' to '{target_status}'",
        )

    shopping_list.status = target_status
    shopping_list.last_modified_by = user_id


# Clones a shopping list as a new draft
def clone_list(db: Session, source_list: ShoppingList, user_id: int) -> ShoppingList:
    new_list = ShoppingList(
        name=f"{source_list.name} (copy)",
        store_id=source_list.store_id,
        status="draft",
        list_organisation=source_list.list_organisation,
        created_by=user_id,
        last_modified_by=user_id,
    )
    db.add(new_list)
    db.flush()

    for item in source_list.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        estimated = product.current_price * item.quantity if product and product.current_price else None

        new_item = ShoppingListItem(
            shopping_list_id=new_list.id,
            product_id=item.product_id,
            quantity=item.quantity,
            estimated_price=estimated,
            display_order=item.display_order,
        )
        db.add(new_item)

    db.commit()
    db.refresh(new_list)
    return new_list


# Builds a shopping list from the user's favourite items for a given store
def build_from_favourites(db: Session, store_id: int, name: str, list_organisation: str, user_id: int) -> ShoppingList:
    favourites = (
        db.query(FavouriteItem)
        .join(Product)
        .filter(FavouriteItem.user_id == user_id, Product.store_id == store_id, Product.is_active.is_(True))
        .all()
    )

    if not favourites:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No favourites found for this store",
        )

    new_list = ShoppingList(
        name=name,
        store_id=store_id,
        status="draft",
        list_organisation=list_organisation,
        created_by=user_id,
        last_modified_by=user_id,
    )
    db.add(new_list)
    db.flush()

    for idx, fav in enumerate(favourites):
        product = db.query(Product).filter(Product.id == fav.product_id).first()
        estimated = product.current_price * fav.typical_quantity if product and product.current_price else None

        item = ShoppingListItem(
            shopping_list_id=new_list.id,
            product_id=fav.product_id,
            quantity=fav.typical_quantity,
            estimated_price=estimated,
            display_order=idx,
        )
        db.add(item)

    db.commit()
    db.refresh(new_list)
    return new_list


# Calculates estimated total for a shopping list
def calculate_estimated_total(items: list[ShoppingListItem]) -> Decimal | None:
    total = Decimal("0")
    has_prices = False

    for item in items:
        if item.estimated_price is not None:
            total += item.estimated_price
            has_prices = True

    return total if has_prices else None
