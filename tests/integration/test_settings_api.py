from backend.models.setting import Setting


class TestGetSettings:
    def test_as_admin(self, client, admin_token, admin_user, db_session):
        db_session.add(Setting(property_id=admin_user.property_id, key="currency", value="GBP"))
        db_session.commit()

        resp = client.get("/api/settings", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_as_resident(self, client, resident_token, resident_user):
        resp = client.get("/api/settings", headers={"Authorization": f"Bearer {resident_token}"})
        assert resp.status_code == 403

    def test_unauthenticated(self, client):
        resp = client.get("/api/settings")
        assert resp.status_code in (401, 403)


class TestUpdateSetting:
    def test_update_backup_location(self, client, admin_token, admin_user, db_session):
        db_session.add(Setting(property_id=admin_user.property_id, key="backup_location", value="/old"))
        db_session.commit()

        resp = client.put(
            "/api/settings/backup_location",
            json={"value": "/new/backups"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 200
        assert resp.json()["value"] == "/new/backups"

    def test_setting_not_found(self, client, admin_token, admin_user):
        resp = client.put(
            "/api/settings/nonexistent",
            json={"value": "test"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 404
