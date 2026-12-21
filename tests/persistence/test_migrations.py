import os
import tempfile

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text


def _run_with_url(db_url, fn):
    old = os.environ.get("DATABASE_URL")
    os.environ["DATABASE_URL"] = db_url
    try:
        fn()
    finally:
        if old is not None:
            os.environ["DATABASE_URL"] = old
        else:
            os.environ.pop("DATABASE_URL", None)


def _get_alembic_config(db_url: str) -> Config:
    config = Config("alembic/alembic.ini")
    config.set_main_option("sqlalchemy.url", db_url)
    return config


class TestMigrations:
    def test_upgrade_to_head(self, tmp_path):
        db_path = tmp_path / "test.db"
        db_url = f"sqlite:///{db_path}"
        config = _get_alembic_config(db_url)

        _run_with_url(db_url, lambda: command.upgrade(config, "head"))

        engine = create_engine(db_url)
        with engine.connect() as conn:
            tables = conn.execute(text("SELECT name FROM sqlite_master WHERE type='table'")).fetchall()
            table_names = {row[0] for row in tables}
            assert "properties" in table_names
            assert "users" in table_names
            assert "settings" in table_names
            assert "stores" in table_names
            assert "bill_types" in table_names
            assert "refresh_tokens" in table_names
            assert "categories" in table_names
            assert "products" in table_names
            assert "price_history" in table_names
            assert "shopping_lists" in table_names
            assert "shopping_list_items" in table_names
            assert "favourite_items" in table_names

    def test_seed_data_present(self, tmp_path):
        db_path = tmp_path / "test.db"
        db_url = f"sqlite:///{db_path}"
        config = _get_alembic_config(db_url)

        _run_with_url(db_url, lambda: command.upgrade(config, "head"))

        engine = create_engine(db_url)
        with engine.connect() as conn:
            stores = conn.execute(text("SELECT COUNT(*) FROM stores")).scalar()
            assert stores == 10

            bill_types = conn.execute(text("SELECT COUNT(*) FROM bill_types")).scalar()
            assert bill_types == 7

            categories = conn.execute(text("SELECT COUNT(*) FROM categories")).scalar()
            assert categories == 15

    def test_downgrade_to_base(self, tmp_path):
        db_path = tmp_path / "test.db"
        db_url = f"sqlite:///{db_path}"
        config = _get_alembic_config(db_url)

        def _migrate():
            command.upgrade(config, "head")
            command.downgrade(config, "base")

        _run_with_url(db_url, _migrate)

        engine = create_engine(db_url)
        with engine.connect() as conn:
            tables = conn.execute(text("SELECT name FROM sqlite_master WHERE type='table'")).fetchall()
            table_names = {row[0] for row in tables}
            assert "users" not in table_names
            assert "properties" not in table_names
