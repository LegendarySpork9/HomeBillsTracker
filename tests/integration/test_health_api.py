class TestHealthEndpoint:
    def test_authenticated(self, client, admin_token, admin_user):
        resp = client.get("/api/health", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] in ("healthy", "degraded")
        assert "database" in data
        assert "disk" in data
        assert "backup" in data
        assert "vault" in data

    def test_unauthenticated(self, client):
        resp = client.get("/api/health")
        assert resp.status_code in (401, 403)

    def test_response_shape(self, client, admin_token, admin_user):
        resp = client.get("/api/health", headers={"Authorization": f"Bearer {admin_token}"})
        data = resp.json()
        assert isinstance(data["database"]["connected"], bool)
        assert isinstance(data["disk"]["total_gb"], (int, float))
        assert isinstance(data["disk"]["free_gb"], (int, float))
        assert isinstance(data["vault"]["connected"], bool)
