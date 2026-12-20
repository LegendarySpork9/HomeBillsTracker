# Load libraries
import logging
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from backend.database import SessionLocal, engine
from backend.models.setting import Setting

logger = logging.getLogger(__name__)


# Gets the backup location from settings or environment
def _get_backup_location(db: Session) -> str:
    setting = db.query(Setting).filter(Setting.key == "backup_location").first()

    if setting and setting.value:
        return setting.value

    return os.environ.get("BACKUP_LOCATION", "./data/backups")


# Gets the maximum number of backups to retain
def _get_max_backups() -> int:
    return int(os.environ.get("MAX_BACKUPS", "10"))


# Records the backup timestamp and success status in settings
def _record_backup_status(db: Session, success: bool) -> None:
    now = datetime.now(timezone.utc).isoformat()

    for key, value in [("last_backup_time", now), ("last_backup_success", str(success).lower())]:
        setting = db.query(Setting).filter(Setting.key == key).first()

        if setting:
            setting.value = value
            setting.updated_at = datetime.now(timezone.utc)


# Removes old backups beyond the retention limit
def _cleanup_old_backups(backup_dir: Path, max_backups: int) -> None:
    backups = sorted(backup_dir.glob("home_bills_tracker_*.db"), key=lambda p: p.stat().st_mtime)

    while len(backups) > max_backups:
        oldest = backups.pop(0)
        oldest.unlink()
        logger.info("Removed old backup: %s", oldest.name)


# Runs the SQLite backup and records the result
def run_backup() -> None:
    db = SessionLocal()

    try:
        backup_dir = Path(_get_backup_location(db))
        backup_dir.mkdir(parents=True, exist_ok=True)

        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        backup_path = backup_dir / f"home_bills_tracker_{timestamp}.db"

        db_url = str(engine.url)
        db_path = db_url.replace("sqlite:///", "")

        source = sqlite3.connect(db_path)
        dest = sqlite3.connect(str(backup_path))
        source.backup(dest)
        dest.close()
        source.close()

        logger.info("Backup created: %s", backup_path)
        _record_backup_status(db, success=True)
        _cleanup_old_backups(backup_dir, _get_max_backups())
        db.commit()

    except Exception:
        logger.error("Backup failed.", exc_info=True)

        try:
            _record_backup_status(db, success=False)
            db.commit()

        except Exception:
            pass

    finally:
        db.close()

