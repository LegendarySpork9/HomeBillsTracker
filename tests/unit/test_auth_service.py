import time

import pytest
from jose import jwt

from backend.services.auth_service import (
    ALGORITHM,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)


class TestPasswordHashing:
    def test_hash_password_produces_bcrypt(self):
        hashed = hash_password("mypassword")
        assert hashed.startswith("$2b$12$")

    def test_verify_password_correct(self):
        hashed = hash_password("correct")
        assert verify_password("correct", hashed) is True

    def test_verify_password_incorrect(self):
        hashed = hash_password("correct")
        assert verify_password("wrong", hashed) is False


class TestJWT:
    def test_create_access_token_valid(self):
        token = create_access_token(user_id=1, role="admin")
        payload = decode_token(token)
        assert payload["sub"] == "1"
        assert payload["role"] == "admin"
        assert payload["type"] == "access"

    def test_create_access_token_has_expiry(self):
        token = create_access_token(user_id=1, role="resident")
        payload = decode_token(token)
        assert "exp" in payload

    def test_decode_token_valid(self):
        token = create_access_token(user_id=42, role="admin")
        payload = decode_token(token)
        assert int(payload["sub"]) == 42

    def test_decode_token_invalid_signature(self):
        payload = {"sub": "1", "role": "admin", "type": "access", "exp": time.time() + 3600}
        token = jwt.encode(payload, "wrong-key", algorithm=ALGORITHM)
        with pytest.raises(Exception):
            decode_token(token)

    def test_decode_token_expired(self):
        payload = {"sub": "1", "role": "admin", "type": "access", "exp": time.time() - 10}
        token = jwt.encode(payload, "test-secret-key-for-testing-only", algorithm=ALGORITHM)
        with pytest.raises(Exception):
            decode_token(token)

    def test_create_refresh_token(self, db_session):
        from backend.models.property import Property
        from backend.models.user import User

        prop = Property(name="Test", type="house")
        db_session.add(prop)
        db_session.flush()
        user = User(username="rftester", password_hash=hash_password("pass"), role="admin", property_id=prop.id)
        db_session.add(user)
        db_session.commit()

        token = create_refresh_token(user.id, db_session)
        payload = decode_token(token)
        assert payload["type"] == "refresh"
        assert int(payload["sub"]) == user.id
        assert payload["exp"] > time.time()
