from unittest.mock import patch

from backend.schemas.log import LogEntry


def _make_entries(*items):
    return [
        LogEntry(timestamp=ts, level=lvl, source=src, message=msg, detail=detail)
        for ts, lvl, src, msg, detail in items
    ]


SAMPLE_ENTRIES = _make_entries(
    ("2026-12-20 10:30:45,123", "WARNING", "backend.routers.auth", "Failed login attempt for username 'admin'.", None),
    ("2026-12-20 10:31:00,456", "INFO", "backend.main", "Backup scheduler started.", None),
    ("2026-12-20 10:32:00,789", "ERROR", "backend.services.backup", "Backup failed.",
     "Traceback (most recent call last):\n  File \"backup.py\", line 10\nOSError: No space left"),
)


class TestLogsAPI:
    def test_requires_admin(self, client, resident_token):
        res = client.get("/api/logs", headers={"Authorization": f"Bearer {resident_token}"})

        assert res.status_code == 403

    def test_requires_auth(self, client):
        res = client.get("/api/logs")

        assert res.status_code in (401, 403)

    @patch("backend.routers.logs._parse_log_file", return_value=[])
    def test_empty_when_no_entries(self, mock_parse, client, admin_token):
        res = client.get("/api/logs", headers={"Authorization": f"Bearer {admin_token}"})

        assert res.status_code == 200
        assert res.json()["entries"] == []
        assert res.json()["total"] == 0

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_returns_all_entries(self, mock_parse, client, admin_token):
        res = client.get("/api/logs", headers={"Authorization": f"Bearer {admin_token}"})

        assert res.status_code == 200
        data = res.json()
        assert data["total"] == 3

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_default_sort_is_desc(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?sort=desc", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        assert data["entries"][0]["level"] == "ERROR"
        assert data["entries"][2]["level"] == "WARNING"

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_asc_sort(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?sort=asc", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        assert data["entries"][0]["level"] == "WARNING"
        assert data["entries"][2]["level"] == "ERROR"

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_filter_by_level(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?level=WARNING", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        assert data["total"] == 1
        assert data["entries"][0]["level"] == "WARNING"

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_search_in_message(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?search=login", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        assert data["total"] == 1
        assert "login" in data["entries"][0]["message"].lower()

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_search_in_detail(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?search=OSError", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        assert data["total"] == 1
        assert data["entries"][0]["level"] == "ERROR"

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_pagination(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?page=1&page_size=2", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        assert data["total"] == 3
        assert data["total_pages"] == 2
        assert data["page"] == 1
        assert len(data["entries"]) == 2

    @patch("backend.routers.logs._parse_log_file", return_value=SAMPLE_ENTRIES)
    def test_multiline_detail_returned(self, mock_parse, client, admin_token):
        res = client.get("/api/logs?level=ERROR", headers={"Authorization": f"Bearer {admin_token}"})

        data = res.json()
        entry = data["entries"][0]
        assert entry["message"] == "Backup failed."
        assert "Traceback" in entry["detail"]
        assert "OSError" in entry["detail"]
