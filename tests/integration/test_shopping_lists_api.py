# Load libraries
from decimal import Decimal

from tests.conftest import *


@pytest.fixture
def shopping_fixtures(db_session, seed_data, admin_user):
    from backend.models.category import Category
    from backend.models.product import Product

    cat = Category(name="Dairy", display_order=1, is_preseeded=True)
    db_session.add(cat)
    db_session.flush()

    products = [
        Product(name="Milk 2L", store_id=seed_data["stores"][0].id, category_id=cat.id, current_price=Decimal("1.50")),
        Product(name="Butter", store_id=seed_data["stores"][0].id, category_id=cat.id, current_price=Decimal("2.00")),
    ]
    for p in products:
        db_session.add(p)
    db_session.commit()

    return {"products": products, "category": cat, "store": seed_data["stores"][0]}


class TestCreateShoppingList:
    def test_create_list(self, client, admin_token, shopping_fixtures):
        response = client.post(
            "/api/shopping-lists",
            json={"name": "Weekly shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Weekly shop"
        assert data["status"] == "draft"
        assert data["list_organisation"] == "grouped_by_category"

    def test_create_list_invalid_store(self, client, admin_token):
        response = client.post(
            "/api/shopping-lists",
            json={"name": "Test", "store_id": 999},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404


class TestListShoppingLists:
    def test_list_all(self, client, admin_token, shopping_fixtures):
        client.post(
            "/api/shopping-lists",
            json={"name": "List 1", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        response = client.get("/api/shopping-lists", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 1

    def test_filter_by_status(self, client, admin_token, shopping_fixtures):
        client.post(
            "/api/shopping-lists",
            json={"name": "List 1", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        response = client.get("/api/shopping-lists?list_status=active", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 0


class TestShoppingListDetail:
    def test_get_list_detail(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Weekly shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        response = client.get(f"/api/shopping-lists/{list_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json()["name"] == "Weekly shop"
        assert response.json()["items"] == []

    def test_get_nonexistent_list(self, client, admin_token):
        response = client.get("/api/shopping-lists/999", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 404


class TestShoppingListItems:
    def test_add_item(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]
        product_id = shopping_fixtures["products"][0].id

        response = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": product_id, "quantity": 2},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["product_name"] == "Milk 2L"
        assert data["quantity"] == 2
        assert float(data["estimated_price"]) == 3.0

    def test_add_item_wrong_store(self, client, admin_token, shopping_fixtures, seed_data, db_session):
        from backend.models.product import Product
        other_product = Product(name="Bread", store_id=seed_data["stores"][1].id, current_price=Decimal("1.00"))
        db_session.add(other_product)
        db_session.commit()

        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        response = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": other_product.id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 422

    def test_update_item(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        item_resp = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        item_id = item_resp.json()["id"]

        response = client.patch(
            f"/api/shopping-lists/{list_id}/items/{item_id}",
            json={"quantity": 3, "checked_off": True},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["quantity"] == 3
        assert response.json()["checked_off"] is True

    def test_delete_item(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        item_resp = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        item_id = item_resp.json()["id"]

        response = client.delete(
            f"/api/shopping-lists/{list_id}/items/{item_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 204


class TestShoppingListLifecycle:
    def test_full_lifecycle(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]
        assert create_resp.json()["status"] == "draft"

        activate_resp = client.post(f"/api/shopping-lists/{list_id}/activate", headers={"Authorization": f"Bearer {admin_token}"})
        assert activate_resp.status_code == 200
        assert activate_resp.json()["status"] == "active"

        complete_resp = client.post(f"/api/shopping-lists/{list_id}/complete", headers={"Authorization": f"Bearer {admin_token}"})
        assert complete_resp.status_code == 200
        assert complete_resp.json()["status"] == "purchased"

        archive_resp = client.post(f"/api/shopping-lists/{list_id}/archive", headers={"Authorization": f"Bearer {admin_token}"})
        assert archive_resp.status_code == 200
        assert archive_resp.json()["status"] == "archived"

    def test_invalid_transition(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        response = client.post(f"/api/shopping-lists/{list_id}/complete", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 422

    def test_delete_non_draft_fails(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]
        client.post(f"/api/shopping-lists/{list_id}/activate", headers={"Authorization": f"Bearer {admin_token}"})

        response = client.delete(f"/api/shopping-lists/{list_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 422


class TestCloneAndFavourites:
    def test_clone_list(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][0].id, "quantity": 2},
            headers={"Authorization": f"Bearer {admin_token}"},
        )

        clone_resp = client.post(f"/api/shopping-lists/{list_id}/clone", headers={"Authorization": f"Bearer {admin_token}"})
        assert clone_resp.status_code == 201
        assert clone_resp.json()["name"] == "Shop (copy)"
        assert clone_resp.json()["status"] == "draft"
        assert clone_resp.json()["item_count"] == 1

    def test_from_favourites(self, client, admin_token, shopping_fixtures):
        client.post(
            "/api/favourites",
            json={"product_id": shopping_fixtures["products"][0].id, "typical_quantity": 2},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        client.post(
            "/api/favourites",
            json={"product_id": shopping_fixtures["products"][1].id, "typical_quantity": 1},
            headers={"Authorization": f"Bearer {admin_token}"},
        )

        response = client.post(
            "/api/shopping-lists/from-favourites",
            json={"name": "My Regulars", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        assert response.json()["item_count"] == 2
        assert response.json()["name"] == "My Regulars"

    def test_from_favourites_no_favourites(self, client, admin_token, shopping_fixtures):
        response = client.post(
            "/api/shopping-lists/from-favourites",
            json={"name": "Empty", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404


class TestBatchCheck:
    def test_batch_check_items(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        item1_resp = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        item2_resp = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][1].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )

        response = client.patch(
            f"/api/shopping-lists/{list_id}/items/check",
            json={"items": [
                {"item_id": item1_resp.json()["id"], "checked_off": True},
                {"item_id": item2_resp.json()["id"], "checked_off": True},
            ]},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert len(response.json()) == 2
        assert all(item["checked_off"] for item in response.json())


class TestUpdateShoppingList:
    def test_update_list_name(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        response = client.patch(
            f"/api/shopping-lists/{list_id}",
            json={"name": "Big Shop"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Big Shop"

    def test_update_list_organisation(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        response = client.patch(
            f"/api/shopping-lists/{list_id}",
            json={"list_organisation": "manual"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["list_organisation"] == "manual"

    def test_update_archived_list_fails(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]
        client.post(f"/api/shopping-lists/{list_id}/activate", headers={"Authorization": f"Bearer {admin_token}"})
        client.post(f"/api/shopping-lists/{list_id}/complete", headers={"Authorization": f"Bearer {admin_token}"})
        client.post(f"/api/shopping-lists/{list_id}/archive", headers={"Authorization": f"Bearer {admin_token}"})

        response = client.patch(
            f"/api/shopping-lists/{list_id}",
            json={"name": "Nope"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 422


class TestItemRestrictions:
    def test_add_item_to_purchased_list_fails(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]
        client.post(f"/api/shopping-lists/{list_id}/activate", headers={"Authorization": f"Bearer {admin_token}"})
        client.post(f"/api/shopping-lists/{list_id}/complete", headers={"Authorization": f"Bearer {admin_token}"})

        response = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 422

    def test_remove_item_from_purchased_list_fails(self, client, admin_token, shopping_fixtures):
        create_resp = client.post(
            "/api/shopping-lists",
            json={"name": "Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        list_id = create_resp.json()["id"]

        item_resp = client.post(
            f"/api/shopping-lists/{list_id}/items",
            json={"product_id": shopping_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        item_id = item_resp.json()["id"]

        client.post(f"/api/shopping-lists/{list_id}/activate", headers={"Authorization": f"Bearer {admin_token}"})
        client.post(f"/api/shopping-lists/{list_id}/complete", headers={"Authorization": f"Bearer {admin_token}"})

        response = client.delete(
            f"/api/shopping-lists/{list_id}/items/{item_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 422

    def test_resident_can_access_lists(self, client, resident_token, shopping_fixtures, admin_token):
        client.post(
            "/api/shopping-lists",
            json={"name": "Shared Shop", "store_id": shopping_fixtures["store"].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )

        response = client.get("/api/shopping-lists", headers={"Authorization": f"Bearer {resident_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 1
        assert response.json()[0]["name"] == "Shared Shop"
