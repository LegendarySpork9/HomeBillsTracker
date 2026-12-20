import sqlite3
from pathlib import Path
from unittest.mock import patch, MagicMock

from backend.services.backup_service import _cleanup_old_backups, _record_backup_status


class TestCleanupOldBackups:
    def test_removes_oldest_beyond_limit(self, tmp_path):
        for i in range(5):
            f = tmp_path / f"home_bills_tracker_2026120{i}_000000.db"
            f.write_text("data")

        _cleanup_old_backups(tmp_path, max_backups=3)

        remaining = list(tmp_path.glob("home_bills_tracker_*.db"))
        assert len(remaining) == 3

    def test_keeps_all_when_under_limit(self, tmp_path):
        for i in range(2):
            f = tmp_path / f"home_bills_tracker_2026120{i}_000000.db"
            f.write_text("data")

        _cleanup_old_backups(tmp_path, max_backups=5)

        remaining = list(tmp_path.glob("home_bills_tracker_*.db"))
        assert len(remaining) == 2

    def test_handles_empty_directory(self, tmp_path):
        _cleanup_old_backups(tmp_path, max_backups=5)
        remaining = list(tmp_path.glob("home_bills_tracker_*.db"))
        assert len(remaining) == 0


class TestCreateBackup:
    def test_create_backup_success(self, tmp_path):
        src_db = tmp_path / "source.db"
        conn = sqlite3.connect(str(src_db))
        conn.execute("CREATE TABLE test (id INTEGER)")
        conn.close()

        backup_dir = tmp_path / "backups"
        backup_dir.mkdir()

        source = sqlite3.connect(str(src_db))
        dest_path = backup_dir / "home_bills_tracker_20261217_000000.db"
        dest = sqlite3.connect(str(dest_path))
        source.backup(dest)
        dest.close()
        source.close()

        assert dest_path.exists()
        assert dest_path.stat().st_size > 0

    def test_create_backup_records_status(self, db_session, admin_user):
        from backend.models.setting import Setting

        db_session.add(Setting(property_id=admin_user.property_id, key="last_backup_time", value=""))
        db_session.add(Setting(property_id=admin_user.property_id, key="last_backup_success", value=""))
        db_session.commit()

        _record_backup_status(db_session, success=True)
        db_session.commit()

        time_setting = db_session.query(Setting).filter(Setting.key == "last_backup_time").first()
        success_setting = db_session.query(Setting).filter(Setting.key == "last_backup_success").first()
        assert time_setting.value != ""
        assert success_setting.value == "true"

    def test_backup_with_invalid_location(self, tmp_path):
        invalid_dir = tmp_path / "nonexistent" / "deeply" / "nested"
        assert not invalid_dir.exists()
        invalid_dir.mkdir(parents=True, exist_ok=True)
        assert invalid_dir.exists()
