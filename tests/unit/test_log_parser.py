import os
from unittest.mock import patch

from backend.routers.logs import _parse_log_file


class TestParseLogFile:
    def test_returns_empty_when_file_missing(self, tmp_path):
        with patch.dict(os.environ, {"LOG_DIR": str(tmp_path)}):
            entries = _parse_log_file()

        assert entries == []

    def test_parses_single_line(self, tmp_path):
        log_file = tmp_path / "home_bills_tracker.log"
        log_file.write_text(
            "2026-12-20 10:30:45,123 WARNING backend.routers.auth Failed login.\n",
            encoding="utf-8",
        )

        with patch.dict(os.environ, {"LOG_DIR": str(tmp_path)}):
            entries = _parse_log_file()

        assert len(entries) == 1
        assert entries[0].timestamp == "2026-12-20 10:30:45,123"
        assert entries[0].level == "WARNING"
        assert entries[0].source == "backend.routers.auth"
        assert entries[0].message == "Failed login."
        assert entries[0].detail is None

    def test_parses_multiple_lines(self, tmp_path):
        log_file = tmp_path / "home_bills_tracker.log"
        log_file.write_text(
            "2026-12-20 10:30:45,123 INFO backend.main First.\n"
            "2026-12-20 10:31:00,456 WARNING backend.routers.auth Second.\n",
            encoding="utf-8",
        )

        with patch.dict(os.environ, {"LOG_DIR": str(tmp_path)}):
            entries = _parse_log_file()

        assert len(entries) == 2
        assert entries[0].message == "First."
        assert entries[1].message == "Second."

    def test_multiline_traceback_becomes_detail(self, tmp_path):
        log_file = tmp_path / "home_bills_tracker.log"
        log_file.write_text(
            "2026-12-20 10:30:45,123 ERROR backend.services.backup Backup failed.\n"
            "Traceback (most recent call last):\n"
            '  File "backup.py", line 10, in run\n'
            "OSError: No space left on device\n",
            encoding="utf-8",
        )

        with patch.dict(os.environ, {"LOG_DIR": str(tmp_path)}):
            entries = _parse_log_file()

        assert len(entries) == 1
        assert entries[0].message == "Backup failed."
        assert "Traceback" in entries[0].detail
        assert "OSError" in entries[0].detail

    def test_mixed_entries_with_and_without_detail(self, tmp_path):
        log_file = tmp_path / "home_bills_tracker.log"
        log_file.write_text(
            "2026-12-20 10:30:45,123 INFO backend.main Clean line.\n"
            "2026-12-20 10:31:00,456 ERROR backend.backup Backup failed.\n"
            "Traceback:\n"
            "  Error detail\n"
            "2026-12-20 10:32:00,789 INFO backend.main Another clean line.\n",
            encoding="utf-8",
        )

        with patch.dict(os.environ, {"LOG_DIR": str(tmp_path)}):
            entries = _parse_log_file()

        assert len(entries) == 3
        assert entries[0].detail is None
        assert entries[1].detail is not None
        assert "Traceback" in entries[1].detail
        assert entries[2].detail is None
