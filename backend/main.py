# Load libraries
import logging.config
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.logging_config import get_logging_config
from backend.routers import auth, categories, favourites, health, logs, products, settings, shopping_lists, stores, users, wizard
from backend.services.backup_service import run_backup

logging.config.dictConfig(get_logging_config())
logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()
scheduler.add_job(
    run_backup,
    trigger=CronTrigger(day_of_week="wed,sun", hour=0, minute=0),
    id="database_backup",
    replace_existing=True,
)


# Manages the application startup and shutdown lifecycle
@asynccontextmanager
async def lifespan(application: FastAPI):
    scheduler.start()
    logger.info("Backup scheduler started.")

    yield
    
    scheduler.shutdown()
    logger.info("Backup scheduler stopped.")


# Creates and configures the FastAPI application
def create_app() -> FastAPI:
    application = FastAPI(title="HomeBillsTracker", version="1.0.0", lifespan=lifespan)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(auth.router)
    application.include_router(users.router)
    application.include_router(settings.router)
    application.include_router(wizard.router)
    application.include_router(health.router)
    application.include_router(logs.router)
    application.include_router(stores.router)
    application.include_router(categories.router)
    application.include_router(products.router)
    application.include_router(shopping_lists.router)
    application.include_router(favourites.router)

    return application


app = create_app()
