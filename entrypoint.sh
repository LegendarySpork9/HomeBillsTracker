#!/bin/bash
set -e

mkdir -p /data /data/backups /data/logs

export DATABASE_URL="sqlite:////data/home_bills_tracker.db"
export LOG_DIR="/data/logs"
export PYTHONPATH="/app:${PYTHONPATH}"

alembic -c alembic/alembic.ini upgrade head

uvicorn backend.main:app --host 0.0.0.0 --port 7071
