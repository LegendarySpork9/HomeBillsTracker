# Load libraries
from tests.conftest import *


@pytest.fixture
def seed_categories(db_session):
    from backend.models.category import Category
    cats = [
        Category(name="Dairy", display_order=1, is_preseeded=True),
        Category(name="Meat & Poultry", display_order=2, is_preseeded=True),
        Category(name="Bakery", display_order=3, is_preseeded=True),
    ]
    for c in cats:
        db_session.add(c)
    db_session.commit()
    return cats


class TestListCategories:
    def test_list_categories(self, client, admin_token, seed_categories):
        response = client.get("/api/categories", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 3
        assert response.json()[0]["name"] == "Dairy"

    def test_list_categories_requires_auth(self, client):
        response = client.get("/api/categories")
        assert response.status_code == 401


class TestCreateCategory:
    def test_create_category(self, client, admin_token):
        response = client.post(
            "/api/categories",
            json={"name": "Frozen", "display_order": 4},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        assert response.json()["name"] == "Frozen"
        assert response.json()["display_order"] == 4

    def test_create_category_auto_order(self, client, admin_token, seed_categories):
        response = client.post(
            "/api/categories",
            json={"name": "New Cat"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        assert response.json()["display_order"] == 4

    def test_create_category_duplicate(self, client, admin_token, seed_categories):
        response = client.post(
            "/api/categories",
            json={"name": "Dairy"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409

    def test_create_category_requires_admin(self, client, resident_token):
        response = client.post(
            "/api/categories",
            json={"name": "Frozen"},
            headers={"Authorization": f"Bearer {resident_token}"},
        )
        assert response.status_code == 403


class TestUpdateCategory:
    def test_update_category_name(self, client, admin_token, seed_categories):
        cat_id = seed_categories[0].id
        response = client.patch(
            f"/api/categories/{cat_id}",
            json={"name": "Dairy & Eggs"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Dairy & Eggs"

    def test_update_category_not_found(self, client, admin_token):
        response = client.patch(
            "/api/categories/999",
            json={"name": "Ghost"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404


class TestDeleteCategory:
    def test_delete_category(self, client, admin_token, seed_categories):
        cat_id = seed_categories[2].id
        response = client.delete(
            f"/api/categories/{cat_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 204

    def test_delete_category_with_products(self, client, admin_token, seed_data, seed_categories, db_session):
        from backend.models.product import Product
        product = Product(name="Milk", store_id=seed_data["stores"][0].id, category_id=seed_categories[0].id)
        db_session.add(product)
        db_session.commit()

        response = client.delete(
            f"/api/categories/{seed_categories[0].id}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409

    def test_delete_category_not_found(self, client, admin_token):
        response = client.delete(
            "/api/categories/999",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404

    def test_delete_reorders_remaining(self, client, admin_token, seed_categories):
        cat_id = seed_categories[1].id
        client.delete(f"/api/categories/{cat_id}", headers={"Authorization": f"Bearer {admin_token}"})

        response = client.get("/api/categories", headers={"Authorization": f"Bearer {admin_token}"})
        categories = response.json()
        assert len(categories) == 2
        assert categories[0]["name"] == "Dairy"
        assert categories[0]["display_order"] == 1
        assert categories[1]["name"] == "Bakery"
        assert categories[1]["display_order"] == 2
