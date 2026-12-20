# Load libraries
from pydantic import BaseModel


class LogEntry(BaseModel):
    timestamp: str
    level: str
    source: str
    message: str
    detail: str | None = None


class LogsResponse(BaseModel):
    entries: list[LogEntry]
    total: int
    page: int
    page_size: int
    total_pages: int
