class TestWizardStatus:
    def test_before_setup(self, client):
        resp = client.get("/api/wizard/status")
        assert resp.status_code == 200
        assert resp.json()["complete"] is False

    def test_after_setup(self, client, admin_user):
        resp = client.get("/api/wizard/status")
        assert resp.status_code == 200
        assert resp.json()["complete"] is True


class TestWizardComplete:
    def test_complete_creates_all_records(self, client, seed_data, db_session):
        store_ids = [s.id for s in seed_data["stores"]]
        bill_type_ids = [bt.id for bt in seed_data["bill_types"]]

        resp = client.post("/api/wizard/complete", json={
            "admin_username": "myadmin",
            "admin_password": "securepass123",
            "property_name": "My House",
            "property_type": "house",
            "currency": "GBP",
            "selected_store_ids": store_ids[:2],
            "selected_bill_type_ids": bill_type_ids[:1],
            "backup_location": "/data/backups",
        })
        assert resp.status_code == 201

        from backend.models.user import User
        from backend.models.property import Property
        from backend.models.setting import Setting
        from backend.models.store import Store
        from backend.models.bill_type import BillType

        assert db_session.query(User).filter(User.role == "admin").count() == 1
        assert db_session.query(Property).count() == 1
        assert db_session.query(Setting).filter(Setting.key == "currency").first().value == "GBP"

        active_stores = db_session.query(Store).filter(Store.is_active == True).count()
        assert active_stores == 2

        enabled_bills = db_session.query(BillType).filter(BillType.is_enabled == True).count()
        assert enabled_bills == 1

    def test_blocked_after_setup(self, client, seed_data, db_session):
        store_ids = [s.id for s in seed_data["stores"]]
        bill_type_ids = [bt.id for bt in seed_data["bill_types"]]
        payload = {
            "admin_username": "admin1",
            "admin_password": "pass123",
            "property_name": "House",
            "property_type": "house",
            "currency": "GBP",
            "selected_store_ids": store_ids,
            "selected_bill_type_ids": bill_type_ids,
            "backup_location": "/data/backups",
        }
        client.post("/api/wizard/complete", json=payload)

        payload["admin_username"] = "admin2"
        resp = client.post("/api/wizard/complete", json=payload)
        assert resp.status_code == 403

    def test_validates_required_fields(self, client):
        resp = client.post("/api/wizard/complete", json={})
        assert resp.status_code == 422
