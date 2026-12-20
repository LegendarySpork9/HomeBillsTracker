import pytest
from sqlalchemy.exc import IntegrityError

from backend.models.bill_type import BillType
from backend.models.property import Property
from backend.models.setting import Setting
from backend.models.store import Store
from backend.models.user import User


class TestPropertyModel:
    def test_create(self, db_session):
        prop = Property(name="Test House", type="house")
        db_session.add(prop)
        db_session.commit()
        assert prop.id is not None
        assert prop.name == "Test House"

    def test_read(self, db_session):
        prop = Property(name="My Flat", type="flat")
        db_session.add(prop)
        db_session.commit()
        result = db_session.query(Property).filter(Property.name == "My Flat").first()
        assert result.type == "flat"


class TestUserModel:
    def test_create(self, db_session, admin_user):
        assert admin_user.id is not None
        assert admin_user.role == "admin"

    def test_unique_username(self, db_session, admin_user):
        dupe = User(
            username="admin",
            password_hash="hash",
            role="resident",
            property_id=admin_user.property_id,
        )
        db_session.add(dupe)
        with pytest.raises(IntegrityError):
            db_session.commit()

    def test_foreign_key_to_property(self, db_session, admin_user):
        result = db_session.query(User).filter(User.id == admin_user.id).first()
        assert result.property_id is not None

    def test_update_role(self, db_session, admin_user):
        admin_user.role = "resident"
        db_session.commit()
        result = db_session.query(User).filter(User.id == admin_user.id).first()
        assert result.role == "resident"

    def test_delete(self, db_session, admin_user):
        user_id = admin_user.id
        db_session.delete(admin_user)
        db_session.commit()
        assert db_session.query(User).filter(User.id == user_id).first() is None

    def test_role_values(self, db_session, admin_user):
        assert admin_user.role in ("admin", "resident")


class TestSettingModel:
    def test_create(self, db_session, admin_user):
        setting = Setting(property_id=admin_user.property_id, key="currency", value="GBP")
        db_session.add(setting)
        db_session.commit()
        assert setting.id is not None

    def test_unique_key_per_property(self, db_session, admin_user):
        s1 = Setting(property_id=admin_user.property_id, key="currency", value="GBP")
        s2 = Setting(property_id=admin_user.property_id, key="currency", value="USD")
        db_session.add(s1)
        db_session.commit()
        db_session.add(s2)
        with pytest.raises(IntegrityError):
            db_session.commit()

    def test_update(self, db_session, admin_user):
        setting = Setting(property_id=admin_user.property_id, key="backup_location", value="/old")
        db_session.add(setting)
        db_session.commit()
        setting.value = "/new"
        db_session.commit()
        result = db_session.query(Setting).filter(Setting.key == "backup_location").first()
        assert result.value == "/new"

    def test_delete(self, db_session, admin_user):
        setting = Setting(property_id=admin_user.property_id, key="temp", value="val")
        db_session.add(setting)
        db_session.commit()
        setting_id = setting.id
        db_session.delete(setting)
        db_session.commit()
        assert db_session.query(Setting).filter(Setting.id == setting_id).first() is None


class TestStoreModel:
    def test_create(self, db_session):
        store = Store(name="Tesco", is_preseeded=True)
        db_session.add(store)
        db_session.commit()
        assert store.id is not None

    def test_unique_name(self, db_session):
        db_session.add(Store(name="ASDA"))
        db_session.commit()
        db_session.add(Store(name="ASDA"))
        with pytest.raises(IntegrityError):
            db_session.commit()

    def test_update(self, db_session):
        store = Store(name="Lidl", is_preseeded=True, is_active=True)
        db_session.add(store)
        db_session.commit()
        store.is_active = False
        db_session.commit()
        result = db_session.query(Store).filter(Store.name == "Lidl").first()
        assert result.is_active is False

    def test_delete(self, db_session):
        store = Store(name="Temp Store")
        db_session.add(store)
        db_session.commit()
        store_id = store.id
        db_session.delete(store)
        db_session.commit()
        assert db_session.query(Store).filter(Store.id == store_id).first() is None


class TestBillTypeModel:
    def test_create(self, db_session):
        bt = BillType(name="Electricity", slug="electricity")
        db_session.add(bt)
        db_session.commit()
        assert bt.id is not None
        assert bt.is_enabled is False

    def test_unique_slug(self, db_session):
        db_session.add(BillType(name="Gas", slug="gas"))
        db_session.commit()
        db_session.add(BillType(name="Gas 2", slug="gas"))
        with pytest.raises(IntegrityError):
            db_session.commit()

    def test_update(self, db_session):
        bt = BillType(name="Water", slug="water", is_enabled=False)
        db_session.add(bt)
        db_session.commit()
        bt.is_enabled = True
        db_session.commit()
        result = db_session.query(BillType).filter(BillType.slug == "water").first()
        assert result.is_enabled is True

    def test_delete(self, db_session):
        bt = BillType(name="Temp", slug="temp")
        db_session.add(bt)
        db_session.commit()
        bt_id = bt.id
        db_session.delete(bt)
        db_session.commit()
        assert db_session.query(BillType).filter(BillType.id == bt_id).first() is None
