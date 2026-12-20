# Load libraries
import os

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker


# Gets the database URL from environment or default
def _get_database_url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "sqlite:///data/home_bills_tracker.db",
    )


engine = create_engine(
    _get_database_url(),
    connect_args={"check_same_thread": False},
)


# Configures SQLite WAL mode and foreign keys on each connection
@event.listens_for(engine, "connect")
def _set_sqlite_wal(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


# Yields a database session for dependency injection
def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()

