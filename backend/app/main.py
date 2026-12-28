"""Prelegal server: the API under /api and the static frontend at /."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from app.database import count_users, create_database

BACKEND_DIR = Path(__file__).resolve().parents[1]


def create_app(
    database_path: Path = BACKEND_DIR / "prelegal.db",
    frontend_dir: Path = BACKEND_DIR.parent / "frontend" / "out",
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        create_database(database_path)
        yield

    app = FastAPI(title="Prelegal", lifespan=lifespan)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        """Fails if the database or its users table is unavailable."""
        count_users(database_path)
        return {"status": "ok"}

    app.frontend("/", directory=frontend_dir)
    return app
