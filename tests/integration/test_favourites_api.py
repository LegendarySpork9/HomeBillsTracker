# Load libraries
from decimal import Decimal

from tests.conftest import *


@pytest.fixture
def fav_fixtures(db_session, seed_data, admin_user):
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

    return {"products": products, "store": seed_data["stores"][0]}


class TestListFavourites:
    def test_list_empty_favourites(self, client, admin_token, fav_fixtures):
        response = client.get("/api/favourites", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert response.json() == []

    def test_list_favourites_with_data(self, client, admin_token, fav_fixtures):
        client.post(
            "/api/favourites",
            json={"product_id": fav_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        response = client.get("/api/favourites", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 1


class TestAddFavourite:
    def test_add_favourite(self, client, admin_token, fav_fixtures):
        response = client.post(
            "/api/favourites",
            json={"product_id": fav_fixtures["products"][0].id, "typical_quantity": 3},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        assert response.json()["product_name"] == "Milk 2L"
        assert response.json()["typical_quantity"] == 3

    def test_add_duplicate_favourite(self, client, admin_token, fav_fixtures):
        client.post(
            "/api/favourites",
            json={"product_id": fav_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        response = client.post(
            "/api/favourites",
            json={"product_id": fav_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409

    def test_add_favourite_invalid_product(self, client, admin_token):
        response = client.post(
            "/api/favourites",
            json={"product_id": 999},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404


class TestUpdateFavourite:
    def test_update_typical_quantity(self, client, admin_token, fav_fixtures):
        create_resp = client.post(
            "/api/favourites",
            json={"product_id": fav_fixtures["products"][0].id, "typical_quantity": 1},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        fav_id = create_resp.json()["id"]

        response = client.patch(
            f"/api/favourites/{fav_id}",
            json={"typical_quantity": 5},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["typical_quantity"] == 5

    def test_update_nonexistent_favourite(self, client, admin_token):
        response = client.patch(
            "/api/favourites/999",
            json={"typical_quantity": 5},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404


class TestDeleteFavourite:
    def test_delete_favourite(self, client, admin_token, fav_fixtures):
        create_resp = client.post(
            "/api/favourites",
            json={"product_id": fav_fixtures["products"][0].id},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        fav_id = create_resp.json()["id"]

        response = client.delete(f"/api/favourites/{fav_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 204

    def test_delete_nonexistent_favourite(self, client, admin_token):
        response = client.delete("/api/favourites/999", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 404
