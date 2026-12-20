import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SIGNING_KEY"] = "test-secret-key-for-testing-only"
os.environ["LOG_DIR"] = "./test_logs"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
from backend.main import app
from backend.models import *  # noqa: F401,F403
from backend.services.auth_service import create_access_token, hash_password


engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


@event.listens_for(engine, "connect")
def _set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(bind=engine)


@pytest.fixture(autouse=True)
def db_session():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client(db_session):
    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def seed_data(db_session):
    from backend.models.store import Store
    from backend.models.bill_type import BillType

    stores = [
        Store(name="ASDA", is_preseeded=True, is_active=True),
        Store(name="Tesco", is_preseeded=True, is_active=True),
        Store(name="Aldi", is_preseeded=True, is_active=True),
    ]
    for s in stores:
        db_session.add(s)

    bill_types = [
        BillType(name="Electricity", slug="electricity", is_enabled=False),
        BillType(name="Gas", slug="gas", is_enabled=False),
        BillType(name="Water", slug="water", is_enabled=False),
    ]
    for bt in bill_types:
        db_session.add(bt)

    db_session.commit()
    return {"stores": stores, "bill_types": bill_types}


@pytest.fixture
def admin_user(db_session):
    from backend.models.property import Property
    from backend.models.user import User

    prop = Property(name="Test House", type="house")
    db_session.add(prop)
    db_session.flush()

    user = User(
        username="admin",
        password_hash=hash_password("adminpass123"),
        role="admin",
        property_id=prop.id,
    )
    db_session.add(user)
    db_session.commit()
    return user


@pytest.fixture
def resident_user(db_session, admin_user):
    from backend.models.user import User

    user = User(
        username="resident",
        password_hash=hash_password("residentpass123"),
        role="resident",
        property_id=admin_user.property_id,
    )
    db_session.add(user)
    db_session.commit()
    return user


@pytest.fixture
def admin_token(admin_user):
    return create_access_token(admin_user.id, admin_user.role)


@pytest.fixture
def resident_token(resident_user):
    return create_access_token(resident_user.id, resident_user.role)
