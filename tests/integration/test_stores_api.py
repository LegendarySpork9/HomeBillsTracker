# Load libraries
from tests.conftest import *


class TestListStores:
    def test_list_stores_returns_active_only(self, client, admin_token, seed_data):
        response = client.get("/api/stores", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 3

    def test_list_stores_requires_auth(self, client):
        response = client.get("/api/stores")
        assert response.status_code == 401

    def test_list_stores_include_inactive(self, client, admin_token, seed_data, db_session):
        from backend.models.store import Store
        store = db_session.query(Store).filter(Store.name == "ASDA").first()
        store.is_active = False
        db_session.commit()

        response = client.get("/api/stores?include_inactive=true", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        assert len(response.json()) == 3


class TestCreateStore:
    def test_create_store(self, client, admin_token):
        response = client.post(
            "/api/stores",
            json={"name": "New Store"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 201
        assert response.json()["name"] == "New Store"
        assert response.json()["is_preseeded"] is False

    def test_create_store_duplicate_name(self, client, admin_token, seed_data):
        response = client.post(
            "/api/stores",
            json={"name": "ASDA"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409

    def test_create_store_requires_admin(self, client, resident_token):
        response = client.post(
            "/api/stores",
            json={"name": "New Store"},
            headers={"Authorization": f"Bearer {resident_token}"},
        )
        assert response.status_code == 403


class TestUpdateStore:
    def test_update_store_name(self, client, admin_token, seed_data):
        store_id = seed_data["stores"][0].id
        response = client.patch(
            f"/api/stores/{store_id}",
            json={"name": "ASDA Express"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "ASDA Express"

    def test_deactivate_store(self, client, admin_token, seed_data):
        store_id = seed_data["stores"][0].id
        response = client.patch(
            f"/api/stores/{store_id}",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert response.json()["is_active"] is False

    def test_update_nonexistent_store(self, client, admin_token):
        response = client.patch(
            "/api/stores/999",
            json={"name": "Ghost"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 404

    def test_update_store_duplicate_name(self, client, admin_token, seed_data):
        store_id = seed_data["stores"][0].id
        response = client.patch(
            f"/api/stores/{store_id}",
            json={"name": "Tesco"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 409


class TestDeleteStore:
    def test_delete_user_created_store(self, client, admin_token):
        create_resp = client.post(
            "/api/stores",
            json={"name": "My Local"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        store_id = create_resp.json()["id"]

        response = client.delete(f"/api/stores/{store_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 204

    def test_delete_preseeded_store_rejected(self, client, admin_token, seed_data):
        store_id = seed_data["stores"][0].id
        response = client.delete(f"/api/stores/{store_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 422

    def test_delete_store_with_products(self, client, admin_token, db_session):
        from backend.models.product import Product

        create_resp = client.post(
            "/api/stores",
            json={"name": "Temp Store"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        store_id = create_resp.json()["id"]
        db_session.add(Product(name="Item", store_id=store_id))
        db_session.commit()

        response = client.delete(f"/api/stores/{store_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 409

    def test_delete_store_with_shopping_lists(self, client, admin_token, admin_user, db_session):
        from backend.models.shopping_list import ShoppingList

        create_resp = client.post(
            "/api/stores",
            json={"name": "Temp Store"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        store_id = create_resp.json()["id"]
        db_session.add(ShoppingList(
            name="Test", store_id=store_id,
            created_by=admin_user.id, last_modified_by=admin_user.id,
        ))
        db_session.commit()

        response = client.delete(f"/api/stores/{store_id}", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 409

    def test_delete_nonexistent_store(self, client, admin_token):
        response = client.delete("/api/stores/999", headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 404

    def test_delete_store_requires_admin(self, client, resident_token):
        response = client.delete("/api/stores/1", headers={"Authorization": f"Bearer {resident_token}"})
        assert response.status_code == 403
