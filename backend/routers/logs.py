# Load libraries
import logging
import math
import os
import re

from fastapi import APIRouter, Depends, Query

from backend.middleware.rbac import require_admin
from backend.models.user import User
from backend.schemas.log import LogEntry, LogsResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/logs", tags=["logs"])

LOG_PATTERN = re.compile(
    r"^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},\d{3}) (\w+) (\S+) (.*)$"
)


# Reads and parses the log file into structured entries
def _parse_log_file() -> list[LogEntry]:
    log_dir = os.environ.get("LOG_DIR", "./logs")
    log_file = os.path.join(log_dir, "home_bills_tracker.log")

    if not os.path.isfile(log_file):
        return []

    entries = []
    current = None

    with open(log_file, "r", encoding="utf-8") as f:
        for line in f:
            line = line.rstrip("\n")
            match = LOG_PATTERN.match(line)

            if match:
                if current:
                    entries.append(current)

                current = LogEntry(
                    timestamp=match.group(1),
                    level=match.group(2),
                    source=match.group(3),
                    message=match.group(4),
                )

            elif current:
                if current.detail:
                    current.detail += "\n" + line

                else:
                    current.detail = line

    if current:
        entries.append(current)

    return entries


# Returns paginated, filtered and sorted log entries
@router.get("", response_model=LogsResponse)
def get_logs(
    level: str | None = Query(None, description="Filter by log level"),
    search: str | None = Query(None, description="Search text in message or source"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(50, ge=1, le=200, description="Entries per page"),
    sort: str = Query("desc", pattern="^(asc|desc)$", description="Sort by timestamp"),
    _: User = Depends(require_admin),
):
    entries = list(_parse_log_file())

    if level:
        level_upper = level.upper()
        entries = [e for e in entries if e.level == level_upper]

    if search:
        search_lower = search.lower()
        entries = [
            e for e in entries
            if search_lower in e.message.lower()
            or search_lower in e.source.lower()
            or (e.detail and search_lower in e.detail.lower())
        ]

    if sort == "desc":
        entries.reverse()

    total = len(entries)
    total_pages = max(1, math.ceil(total / page_size))
    start = (page - 1) * page_size
    page_entries = entries[start:start + page_size]

    return LogsResponse(
        entries=page_entries,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
