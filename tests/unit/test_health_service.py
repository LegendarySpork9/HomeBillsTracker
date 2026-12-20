from unittest.mock import patch

from backend.services.health_service import check_database, check_disk, get_health


class TestCheckDatabase:
    def test_connected(self, db_session):
        result = check_database(db_session)
        assert result.connected is True
        assert result.mode in ("wal", "delete", "memory")

    def test_disconnected(self):
        class FakeSession:
            def execute(self, _):
                raise Exception("DB down")
        result = check_database(FakeSession())
        assert result.connected is False


class TestCheckDisk:
    def test_returns_disk_values(self):
        result = check_disk()
        assert result.total_gb > 0
        assert result.free_gb >= 0
        assert result.used_gb >= 0


class TestGetHealth:
    def test_all_healthy(self, db_session):
        result = get_health(db_session)
        assert result.status == "healthy"
        assert result.database.connected is True

    def test_degraded_when_db_down(self):
        class FakeSession:
            def execute(self, _):
                raise Exception("DB down")
            def query(self, *args, **kwargs):
                return self
            def filter(self, *args, **kwargs):
                return self
            def first(self):
                return None

        result = get_health(FakeSession())
        assert result.status == "degraded"
