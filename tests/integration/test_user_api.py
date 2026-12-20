class TestListUsers:
    def test_as_admin(self, client, admin_token, admin_user):
        resp = client.get("/api/users", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_as_resident(self, client, resident_token, resident_user):
        resp = client.get("/api/users", headers={"Authorization": f"Bearer {resident_token}"})
        assert resp.status_code == 403


class TestCreateUser:
    def test_create_as_admin(self, client, admin_token, admin_user):
        resp = client.post(
            "/api/users",
            json={"username": "newuser", "password": "pass123", "role": "resident"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["username"] == "newuser"
        assert data["role"] == "resident"

    def test_duplicate_username(self, client, admin_token, admin_user):
        resp = client.post(
            "/api/users",
            json={"username": "admin", "password": "pass123", "role": "resident"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 409


class TestUpdateUser:
    def test_update_role(self, client, admin_token, resident_user):
        resp = client.patch(
            f"/api/users/{resident_user.id}",
            json={"role": "admin"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 200
        assert resp.json()["role"] == "admin"

    def test_deactivate_user(self, client, admin_token, resident_user):
        resp = client.patch(
            f"/api/users/{resident_user.id}",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 200
        assert resp.json()["is_active"] is False
