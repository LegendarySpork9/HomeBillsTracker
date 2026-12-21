# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import get_current_user
from backend.models.product import Product
from backend.models.shopping_list import ShoppingList
from backend.models.shopping_list_item import ShoppingListItem
from backend.models.store import Store
from backend.models.user import User
from backend.schemas.shopping_list import (
    BatchCheckRequest,
    FromFavouritesRequest,
    ShoppingListCreate,
    ShoppingListDetail,
    ShoppingListItemCreate,
    ShoppingListItemResponse,
    ShoppingListItemUpdate,
    ShoppingListResponse,
    ShoppingListUpdate,
)
from backend.services.shopping_list_service import (
    build_from_favourites,
    calculate_estimated_total,
    clone_list,
    transition_status,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/shopping-lists", tags=["shopping-lists"])


# Builds a ShoppingListResponse from a ShoppingList model
def _build_list_response(shopping_list: ShoppingList) -> ShoppingListResponse:
    return ShoppingListResponse(
        id=shopping_list.id,
        name=shopping_list.name,
        store_id=shopping_list.store_id,
        store_name=shopping_list.store.name,
        status=shopping_list.status,
        list_organisation=shopping_list.list_organisation,
        created_by=shopping_list.created_by,
        created_by_username=shopping_list.creator.username,
        last_modified_by=shopping_list.last_modified_by,
        item_count=len(shopping_list.items),
        estimated_total=calculate_estimated_total(shopping_list.items),
        created_at=shopping_list.created_at,
        updated_at=shopping_list.updated_at,
    )


# Builds item response with product and category info
def _build_item_response(item: ShoppingListItem) -> ShoppingListItemResponse:
    return ShoppingListItemResponse(
        id=item.id,
        product_id=item.product_id,
        product_name=item.product.name,
        category_name=item.product.category.name if item.product.category else None,
        category_id=item.product.category_id,
        quantity=item.quantity,
        estimated_price=item.estimated_price,
        checked_off=item.checked_off,
        display_order=item.display_order,
        created_at=item.created_at,
    )


# Lists shopping lists with optional status filter
@router.get("", response_model=list[ShoppingListResponse])
def list_shopping_lists(
    list_status: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(ShoppingList)

    if list_status:
        query = query.filter(ShoppingList.status == list_status)

    lists = query.order_by(ShoppingList.updated_at.desc()).all()
    return [_build_list_response(sl) for sl in lists]


# Creates a new shopping list
@router.post("", response_model=ShoppingListResponse, status_code=status.HTTP_201_CREATED)
def create_shopping_list(
    request: ShoppingListCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    store = db.query(Store).filter(Store.id == request.store_id, Store.is_active.is_(True)).first()

    if not store:
        logger.warning("Shopping list creation failed, store ID %s not found or inactive.", request.store_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found or inactive")

    shopping_list = ShoppingList(
        name=request.name,
        store_id=request.store_id,
        list_organisation=request.list_organisation,
        created_by=current_user.id,
        last_modified_by=current_user.id,
    )
    db.add(shopping_list)
    db.commit()
    db.refresh(shopping_list)

    logger.info("Shopping list '%s' created by user '%s' (ID %s).", shopping_list.name, current_user.username, shopping_list.id)
    return _build_list_response(shopping_list)


# Builds a new list from the user's favourites
@router.post("/from-favourites", response_model=ShoppingListResponse, status_code=status.HTTP_201_CREATED)
def create_from_favourites(
    request: FromFavouritesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    store = db.query(Store).filter(Store.id == request.store_id, Store.is_active.is_(True)).first()

    if not store:
        logger.warning("From-favourites creation failed, store ID %s not found or inactive.", request.store_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found or inactive")

    new_list = build_from_favourites(db, request.store_id, request.name, request.list_organisation, current_user.id)
    logger.info("Shopping list '%s' created from favourites by user '%s' (ID %s).", new_list.name, current_user.username, new_list.id)
    return _build_list_response(new_list)


# Gets full shopping list detail with items
@router.get("/{list_id}", response_model=ShoppingListDetail)
def get_shopping_list(
    list_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    items = shopping_list.items

    if shopping_list.list_organisation == "grouped_by_category":
        items = sorted(items, key=lambda i: (i.product.category.display_order if i.product.category else 999, i.product.name))
        
    elif shopping_list.list_organisation == "manual":
        items = sorted(items, key=lambda i: i.display_order)

    return ShoppingListDetail(
        id=shopping_list.id,
        name=shopping_list.name,
        store_id=shopping_list.store_id,
        store_name=shopping_list.store.name,
        status=shopping_list.status,
        list_organisation=shopping_list.list_organisation,
        created_by=shopping_list.created_by,
        created_by_username=shopping_list.creator.username,
        last_modified_by=shopping_list.last_modified_by,
        items=[_build_item_response(item) for item in items],
        estimated_total=calculate_estimated_total(shopping_list.items),
        created_at=shopping_list.created_at,
        updated_at=shopping_list.updated_at,
    )


# Updates shopping list metadata
@router.patch("/{list_id}", response_model=ShoppingListResponse)
def update_shopping_list(
    list_id: int,
    request: ShoppingListUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for update.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    if shopping_list.status == "archived":
        logger.warning("Attempt to edit archived shopping list ID %s.", list_id)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Cannot edit an archived list")

    if request.name is not None:
        shopping_list.name = request.name

    if request.list_organisation is not None:
        shopping_list.list_organisation = request.list_organisation

    shopping_list.last_modified_by = current_user.id
    db.commit()
    db.refresh(shopping_list)

    logger.info("Shopping list '%s' (ID %s) updated by user '%s'.", shopping_list.name, list_id, current_user.username)
    return _build_list_response(shopping_list)


# Deletes a draft shopping list
@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shopping_list(
    list_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for deletion.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    if shopping_list.status != "draft":
        logger.warning("Attempt to delete non-draft shopping list ID %s (status '%s').", list_id, shopping_list.status)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Only draft lists can be deleted")

    list_name = shopping_list.name
    db.delete(shopping_list)
    db.commit()
    logger.info("Shopping list '%s' (ID %s) deleted.", list_name, list_id)


# Batch check/uncheck items (for offline sync)
@router.patch("/{list_id}/items/check", response_model=list[ShoppingListItemResponse])
def batch_check_items(
    list_id: int,
    request: BatchCheckRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for batch check.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    updated_items = []

    for check in request.items:
        item = (
            db.query(ShoppingListItem)
            .filter(ShoppingListItem.id == check.item_id, ShoppingListItem.shopping_list_id == list_id)
            .first()
        )

        if item:
            item.checked_off = check.checked_off
            updated_items.append(item)

    shopping_list.last_modified_by = current_user.id
    db.commit()

    logger.info("Batch check on list ID %s: %s items updated by user '%s'.", list_id, len(updated_items), current_user.username)
    return [_build_item_response(item) for item in updated_items]


# Adds an item to a shopping list
@router.post("/{list_id}/items", response_model=ShoppingListItemResponse, status_code=status.HTTP_201_CREATED)
def add_item(
    list_id: int,
    request: ShoppingListItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for adding item.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    if shopping_list.status not in ("draft", "active"):
        logger.warning("Attempt to add item to list ID %s with status '%s'.", list_id, shopping_list.status)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Cannot add items to this list")

    product = db.query(Product).filter(Product.id == request.product_id, Product.is_active.is_(True)).first()

    if not product:
        logger.warning("Product ID %s not found or inactive when adding to list ID %s.", request.product_id, list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")

    if product.store_id != shopping_list.store_id:
        logger.warning("Product ID %s belongs to store %s, not list store %s.", request.product_id, product.store_id, shopping_list.store_id)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Product does not belong to this list's store")

    max_order = max((i.display_order for i in shopping_list.items), default=-1)
    estimated = product.current_price * request.quantity if product.current_price else None

    item = ShoppingListItem(
        shopping_list_id=list_id,
        product_id=request.product_id,
        quantity=request.quantity,
        estimated_price=estimated,
        display_order=max_order + 1,
    )
    db.add(item)
    shopping_list.last_modified_by = current_user.id
    db.commit()
    db.refresh(item)

    logger.info("Item '%s' (qty %s) added to list '%s' (ID %s) by user '%s'.", product.name, request.quantity, shopping_list.name, list_id, current_user.username)
    return _build_item_response(item)


# Updates a shopping list item
@router.patch("/{list_id}/items/{item_id}", response_model=ShoppingListItemResponse)
def update_item(
    list_id: int,
    item_id: int,
    request: ShoppingListItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = (
        db.query(ShoppingListItem)
        .filter(ShoppingListItem.id == item_id, ShoppingListItem.shopping_list_id == list_id)
        .first()
    )

    if not item:
        logger.warning("Item ID %s not found on list ID %s.", item_id, list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    if request.quantity is not None:
        item.quantity = request.quantity
        product = db.query(Product).filter(Product.id == item.product_id).first()
        item.estimated_price = product.current_price * request.quantity if product and product.current_price else None

    if request.checked_off is not None:
        item.checked_off = request.checked_off

    if request.display_order is not None:
        item.display_order = request.display_order

    item.shopping_list.last_modified_by = current_user.id
    db.commit()
    db.refresh(item)

    logger.info("Item ID %s updated on list ID %s by user '%s'.", item_id, list_id, current_user.username)
    return _build_item_response(item)


# Removes an item from a shopping list
@router.delete("/{list_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    list_id: int,
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = (
        db.query(ShoppingListItem)
        .filter(ShoppingListItem.id == item_id, ShoppingListItem.shopping_list_id == list_id)
        .first()
    )

    if not item:
        logger.warning("Item ID %s not found on list ID %s for removal.", item_id, list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    shopping_list = item.shopping_list

    if shopping_list.status not in ("draft", "active"):
        logger.warning("Attempt to remove item from list ID %s with status '%s'.", list_id, shopping_list.status)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Cannot remove items from this list")

    product_name = item.product.name
    shopping_list.last_modified_by = current_user.id
    db.delete(item)
    db.commit()
    logger.info("Item '%s' removed from list '%s' (ID %s) by user '%s'.", product_name, shopping_list.name, list_id, current_user.username)


# Transitions list from draft to active
@router.post("/{list_id}/activate", response_model=ShoppingListResponse)
def activate_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for activation.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    transition_status(shopping_list, "active", current_user.id)
    db.commit()
    db.refresh(shopping_list)

    logger.info("Shopping list '%s' (ID %s) activated by user '%s'.", shopping_list.name, list_id, current_user.username)
    return _build_list_response(shopping_list)


# Transitions list from active to purchased
@router.post("/{list_id}/complete", response_model=ShoppingListResponse)
def complete_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for completion.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    transition_status(shopping_list, "purchased", current_user.id)
    db.commit()
    db.refresh(shopping_list)

    logger.info("Shopping list '%s' (ID %s) marked as purchased by user '%s'.", shopping_list.name, list_id, current_user.username)
    return _build_list_response(shopping_list)


# Transitions list from purchased to archived
@router.post("/{list_id}/archive", response_model=ShoppingListResponse)
def archive_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for archiving.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    transition_status(shopping_list, "archived", current_user.id)
    db.commit()
    db.refresh(shopping_list)

    logger.info("Shopping list '%s' (ID %s) archived by user '%s'.", shopping_list.name, list_id, current_user.username)
    return _build_list_response(shopping_list)


# Clones a shopping list as a new draft
@router.post("/{list_id}/clone", response_model=ShoppingListResponse, status_code=status.HTTP_201_CREATED)
def clone_shopping_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shopping_list = db.query(ShoppingList).filter(ShoppingList.id == list_id).first()

    if not shopping_list:
        logger.warning("Shopping list ID %s not found for cloning.", list_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")

    new_list = clone_list(db, shopping_list, current_user.id)
    logger.info("Shopping list '%s' (ID %s) cloned as '%s' (ID %s) by user '%s'.", shopping_list.name, list_id, new_list.name, new_list.id, current_user.username)
    return _build_list_response(new_list)
