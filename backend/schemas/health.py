# Load libraries
from datetime import datetime

from pydantic import BaseModel


class DatabaseHealth(BaseModel):
    connected: bool
    mode: str = ""


class DiskHealth(BaseModel):
    total_gb: float
    used_gb: float
    free_gb: float


class BackupHealth(BaseModel):
    last_run: datetime | None = None
    success: bool | None = None
    location: str = ""


class VaultHealth(BaseModel):
    connected: bool
    authenticated: bool


class HealthResponse(BaseModel):
    status: str
    database: DatabaseHealth
    disk: DiskHealth
    backup: BackupHealth
    vault: VaultHealth
