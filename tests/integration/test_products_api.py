# Load libraries
from decimal import Decimal

from tests.conftest import *


@pytest.fixture
def seed_products(db_session, seed_data):
    from backend.models.category import Category
    from backend.models.product import Product

    cat = Category(name="Dairy", display_order=1, is_preseeded=True)
    db_session.add(cat)
    db_session.flush()

    products = [
        Product(name="Milk 2L", store_id=seed_data["stores"][0].id, category_id=cat.id, current_price=Decimal("1.50")),
        Product(name="Butter", store_id=seed_data["stores"][0].id, category_id=cat.id, current_price=Decimal("2.00")),
        Product(name="Milk 2L", store_id=seed_data["stores"][1].id, category_id=cat.id, current_price=Decimal("1.45")),
    ]
    for p in products:
        db_session.add(p)
    db_session.commit()

    return {"products": products, "category": cat}


class TestListProducts:
    def test_list_all_products(self, client, admin_token, seed_products):
        response = client.get("/api/products", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 3

    def test_filter_by_store(self, client, admin_token, seed_products, seed_data):
        store_id = seed_data["stores"][0].id
        response = client.get(f"/api/products?store_id={store_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 2

    def test_filter_by_category(self, client, admin_token, seed_products):
        cat_id = seed_products["category"].id
        response = client.get(f"/api/products?category_id={cat_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 3

    def test_search_products(self, client, admin_token, seed_products):
        response = client.get("/api/products?search=milk", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 2

    def test_list_products_requires_auth(self, client):
        response = client.get("/api/products")
        assert response.status_code == 401


class TestCreateProduct:
    def test_create_product(self, client, admin_token, seed_data):
        response = client.post(
            "/api/products",
            json={"name": "Bread", "store_id": seed_data["stores"][0].id, "current_price": "1.20"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        assert response.json()["name"] == "Bread"

    def test_create_product_duplicate(self, client, admin_token, seed_products, seed_data):
        response = client.post(
            "/api/products",
            json={"name": "Milk 2L", "store_id": seed_data["stores"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409

    def test_create_product_invalid_store(self, client, admin_token):
        response = client.post(
            "/api/products",
            json={"name": "Bread", "store_id": 999},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404

    def test_create_product_invalid_category(self, client, admin_token, seed_data):
        response = client.post(
            "/api/products",
            json={"name": "Bread", "store_id": seed_data["stores"][0].id, "category_id": 999},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404


class TestGetProduct:
    def test_get_product_detail(self, client, admin_token, seed_products):
        product_id = seed_products["products"][0].id
        response = client.get(f"/api/products/{product_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Milk 2L"
        assert data["store_name"] == "ASDA"
        assert data["category_name"] == "Dairy"
        assert "price_history" in data

    def test_get_product_not_found(self, client, admin_token):
        response = client.get("/api/products/999", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 404


class TestUpdateProduct:
    def test_update_product_name(self, client, admin_token, seed_products):
        product_id = seed_products["products"][0].id
        response = client.patch(
            f"/api/products/{product_id}",
            json={"name": "Semi-Skimmed Milk 2L"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Semi-Skimmed Milk 2L"

    def test_update_product_not_found(self, client, admin_token):
        response = client.patch(
            "/api/products/999",
            json={"name": "Ghost"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404

    def test_update_product_duplicate_name(self, client, admin_token, seed_products):
        product_id = seed_products["products"][0].id
        response = client.patch(
            f"/api/products/{product_id}",
            json={"name": "Butter"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409

    def test_update_product_price(self, client, admin_token, seed_products):
        product_id = seed_products["products"][0].id
        response = client.patch(
            f"/api/products/{product_id}",
            json={"current_price": "1.75"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert float(response.json()["current_price"]) == 1.75

    def test_update_product_category(self, client, admin_token, seed_products, db_session):
        from backend.models.category import Category
        new_cat = Category(name="Chilled", display_order=2)
        db_session.add(new_cat)
        db_session.commit()

        product_id = seed_products["products"][0].id
        response = client.patch(
            f"/api/products/{product_id}",
            json={"category_id": new_cat.id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["category_id"] == new_cat.id

    def test_update_product_deactivate(self, client, admin_token, seed_products):
        product_id = seed_products["products"][0].id
        response = client.patch(
            f"/api/products/{product_id}",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["is_active"] is False

    def test_include_inactive_products(self, client, admin_token, seed_products):
        product_id = seed_products["products"][0].id
        client.patch(
            f"/api/products/{product_id}",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {admin_token}"},
        )

        active_resp = client.get("/api/products", headers={"Authorization": f"Bearer {admin_token}"})
        assert len(active_resp.json()) == 2

        all_resp = client.get("/api/products?include_inactive=true", headers={"Authorization": f"Bearer {admin_token}"})
        assert len(all_resp.json()) == 3
