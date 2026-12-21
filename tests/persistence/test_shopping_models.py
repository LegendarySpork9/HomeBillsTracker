# Load libraries
from decimal import Decimal

from tests.conftest import *


class TestCategoryModel:
    def test_create_category(self, db_session):
        from backend.models.category import Category
        cat = Category(name="Dairy", display_order=1, is_preseeded=True)
        db_session.add(cat)
        db_session.commit()
        assert cat.id is not None
        assert cat.name == "Dairy"

    def test_category_unique_name(self, db_session):
        from backend.models.category import Category
        from sqlalchemy.exc import IntegrityError
        db_session.add(Category(name="Dairy", display_order=1))
        db_session.commit()
        db_session.add(Category(name="Dairy", display_order=2))
        with pytest.raises(IntegrityError):
            db_session.commit()


class TestProductModel:
    def test_create_product(self, db_session, seed_data):
        from backend.models.product import Product
        product = Product(name="Milk", store_id=seed_data["stores"][0].id, current_price=Decimal("1.50"))
        db_session.add(product)
        db_session.commit()
        assert product.id is not None
        assert product.store_id == seed_data["stores"][0].id

    def test_product_unique_name_per_store(self, db_session, seed_data):
        from backend.models.product import Product
        from sqlalchemy.exc import IntegrityError
        db_session.add(Product(name="Milk", store_id=seed_data["stores"][0].id))
        db_session.commit()
        db_session.add(Product(name="Milk", store_id=seed_data["stores"][0].id))
        with pytest.raises(IntegrityError):
            db_session.commit()

    def test_same_name_different_stores(self, db_session, seed_data):
        from backend.models.product import Product
        db_session.add(Product(name="Milk", store_id=seed_data["stores"][0].id))
        db_session.add(Product(name="Milk", store_id=seed_data["stores"][1].id))
        db_session.commit()


class TestShoppingListModel:
    def test_create_shopping_list(self, db_session, seed_data, admin_user):
        from backend.models.shopping_list import ShoppingList
        sl = ShoppingList(
            name="Weekly shop",
            store_id=seed_data["stores"][0].id,
            created_by=admin_user.id,
            last_modified_by=admin_user.id,
        )
        db_session.add(sl)
        db_session.commit()
        assert sl.id is not None
        assert sl.status == "draft"
        assert sl.list_organisation == "grouped_by_category"

    def test_cascade_delete_items(self, db_session, seed_data, admin_user):
        from backend.models.product import Product
        from backend.models.shopping_list import ShoppingList
        from backend.models.shopping_list_item import ShoppingListItem

        product = Product(name="Milk", store_id=seed_data["stores"][0].id)
        db_session.add(product)
        db_session.flush()

        sl = ShoppingList(
            name="Shop",
            store_id=seed_data["stores"][0].id,
            created_by=admin_user.id,
            last_modified_by=admin_user.id,
        )
        db_session.add(sl)
        db_session.flush()

        item = ShoppingListItem(shopping_list_id=sl.id, product_id=product.id)
        db_session.add(item)
        db_session.commit()

        db_session.delete(sl)
        db_session.commit()

        assert db_session.query(ShoppingListItem).count() == 0


class TestFavouriteItemModel:
    def test_create_favourite(self, db_session, seed_data, admin_user):
        from backend.models.favourite_item import FavouriteItem
        from backend.models.product import Product

        product = Product(name="Milk", store_id=seed_data["stores"][0].id)
        db_session.add(product)
        db_session.flush()

        fav = FavouriteItem(user_id=admin_user.id, product_id=product.id, typical_quantity=2)
        db_session.add(fav)
        db_session.commit()
        assert fav.id is not None

    def test_unique_user_product(self, db_session, seed_data, admin_user):
        from backend.models.favourite_item import FavouriteItem
        from backend.models.product import Product
        from sqlalchemy.exc import IntegrityError

        product = Product(name="Milk", store_id=seed_data["stores"][0].id)
        db_session.add(product)
        db_session.flush()

        db_session.add(FavouriteItem(user_id=admin_user.id, product_id=product.id))
        db_session.commit()
        db_session.add(FavouriteItem(user_id=admin_user.id, product_id=product.id))
        with pytest.raises(IntegrityError):
            db_session.commit()
