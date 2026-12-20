from fastapi import FastAPI, Depends
from fastapi.testclient import TestClient

from backend.middleware.rbac import get_current_user, require_admin
from backend.services.auth_service import create_access_token


def _make_app(dependency):
    test_app = FastAPI()

    @test_app.get("/test")
    def _endpoint(user=Depends(dependency)):
        return {"id": user.id, "role": user.role}

    return test_app


class TestGetCurrentUser:
    def test_missing_token(self, client):
        resp = client.get("/api/health")
        assert resp.status_code in (401, 403)

    def test_valid_token(self, client, admin_user, admin_token):
        resp = client.get("/api/health", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200

    def test_inactive_user(self, client, admin_user, db_session):
        admin_user.is_active = False
        db_session.commit()
        token = create_access_token(admin_user.id, admin_user.role)
        resp = client.get("/api/health", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 401


class TestRequireAdmin:
    def test_admin_allowed(self, client, admin_token):
        resp = client.get("/api/users", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200

    def test_resident_forbidden(self, client, resident_token):
        resp = client.get("/api/users", headers={"Authorization": f"Bearer {resident_token}"})
        assert resp.status_code == 403

    def test_require_role_resident(self, client, resident_token, resident_user):
        resp = client.get("/api/health", headers={"Authorization": f"Bearer {resident_token}"})
        assert resp.status_code == 200
