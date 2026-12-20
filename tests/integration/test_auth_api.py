class TestLogin:
    def test_login_success(self, client, admin_user):
        resp = client.post("/api/auth/login", json={"username": "admin", "password": "adminpass123"})
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"

    def test_login_wrong_password(self, client, admin_user):
        resp = client.post("/api/auth/login", json={"username": "admin", "password": "wrong"})
        assert resp.status_code == 401

    def test_login_nonexistent_user(self, client):
        resp = client.post("/api/auth/login", json={"username": "ghost", "password": "nope"})
        assert resp.status_code == 401

    def test_login_inactive_user(self, client, admin_user, db_session):
        admin_user.is_active = False
        db_session.commit()
        resp = client.post("/api/auth/login", json={"username": "admin", "password": "adminpass123"})
        assert resp.status_code == 401


class TestRefresh:
    def test_refresh_token(self, client, admin_user):
        login_resp = client.post("/api/auth/login", json={"username": "admin", "password": "adminpass123"})
        refresh_token = login_resp.json()["refresh_token"]

        resp = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_refresh_with_invalid_token(self, client):
        resp = client.post("/api/auth/refresh", json={"refresh_token": "invalid.token.here"})
        assert resp.status_code == 401

    def test_refresh_with_expired_token(self, client, admin_user, db_session):
        import time
        from jose import jwt
        from backend.services.auth_service import ALGORITHM
        import hashlib
        from backend.models.refresh_token import RefreshToken
        from datetime import datetime, timezone

        payload = {"sub": str(admin_user.id), "type": "refresh", "exp": time.time() - 10}
        token = jwt.encode(payload, "test-secret-key-for-testing-only", algorithm=ALGORITHM)
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        db_session.add(RefreshToken(
            token_hash=token_hash, user_id=admin_user.id,
            expires_at=datetime(2020, 1, 1, tzinfo=timezone.utc),
        ))
        db_session.commit()

        resp = client.post("/api/auth/refresh", json={"refresh_token": token})
        assert resp.status_code == 401


class TestLogout:
    def test_logout_blacklists_refresh(self, client, admin_user):
        login_resp = client.post("/api/auth/login", json={"username": "admin", "password": "adminpass123"})
        refresh_token = login_resp.json()["refresh_token"]

        resp = client.post("/api/auth/logout", json={"refresh_token": refresh_token})
        assert resp.status_code == 204

        resp = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
        assert resp.status_code == 401


class TestProtectedEndpoint:
    def test_without_token(self, client):
        resp = client.get("/api/health")
        assert resp.status_code in (401, 403)
