# Load libraries
import logging
import shutil
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.models.setting import Setting
from backend.schemas.health import (
    BackupHealth,
    DatabaseHealth,
    DiskHealth,
    HealthResponse,
    VaultHealth,
)

logger = logging.getLogger(__name__)


# Checks database connectivity and journal mode
def check_database(db: Session) -> DatabaseHealth:
    try:
        result = db.execute(text("PRAGMA journal_mode")).scalar()

        return DatabaseHealth(connected=True, mode=result or "unknown")

    except Exception:
        logger.warning("Database health check failed.", exc_info=True)
        return DatabaseHealth(connected=False, mode="")


# Checks available disk space
def check_disk() -> DiskHealth:
    try:
        usage = shutil.disk_usage("/data")

    except FileNotFoundError:
        usage = shutil.disk_usage(".")

    return DiskHealth(
        total_gb=round(usage.total / (1024**3), 1),
        used_gb=round(usage.used / (1024**3), 1),
        free_gb=round(usage.free / (1024**3), 1),
    )


# Checks the last backup status from settings
def check_backup(db: Session) -> BackupHealth:
    last_run_setting = (
        db.query(Setting).filter(Setting.key == "last_backup_time").first()
    )
    success_setting = (
        db.query(Setting).filter(Setting.key == "last_backup_success").first()
    )
    location_setting = (
        db.query(Setting).filter(Setting.key == "backup_location").first()
    )

    return BackupHealth(
        last_run=datetime.fromisoformat(last_run_setting.value) if last_run_setting and last_run_setting.value else None,
        success=success_setting.value == "true" if success_setting else None,
        location=location_setting.value if location_setting else "",
    )


# Checks Vault connectivity and authentication
def check_vault() -> VaultHealth:
    try:
        from backend.config import get_config
        from backend.services.vault_service import get_vault_secrets

        config = get_config()

        if not config.get("vault", {}).get("address"):
            return VaultHealth(connected=False, authenticated=False)

        secrets = get_vault_secrets(config, "home-bills-tracker/jwt")

        if secrets is not None:
            return VaultHealth(connected=True, authenticated=True)

        return VaultHealth(connected=False, authenticated=False)

    except Exception:
        logger.warning("Vault health check failed.", exc_info=True)
        return VaultHealth(connected=False, authenticated=False)


# Aggregates all health checks into a single response
def get_health(db: Session) -> HealthResponse:
    database = check_database(db)
    disk = check_disk()
    backup = check_backup(db)
    vault = check_vault()

    degraded = not database.connected
    status = "degraded" if degraded else "healthy"

    return HealthResponse(
        status=status,
        database=database,
        disk=disk,
        backup=backup,
        vault=vault,
    )

