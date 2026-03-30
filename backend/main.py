"""FastAPI application entry point for the procurement search backend."""

from __future__ import annotations

import json
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.ranking.engine import RankingEngine
from backend.profile.manager import ProfileManager
from backend.api.routes import router, set_dependencies


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize ranking engine and profile manager on startup."""
    # Load catalog
    catalog_path = settings.DATA_DIR / "catalog.json"
    with open(catalog_path, "r", encoding="utf-8") as f:
        catalog = json.load(f)

    # Initialize components
    engine = RankingEngine(catalog)
    profile_mgr = ProfileManager()

    # Inject into routes
    set_dependencies(engine, profile_mgr, catalog)

    print(f"Loaded {len(catalog)} products, {len(profile_mgr.list_users())} users")
    print(f"Server ready at http://{settings.HOST}:{settings.PORT}")

    yield  # App runs here

    print("Shutting down...")


app = FastAPI(
    title="Procurement Search API",
    description="Personalized procurement search with BM25 + TF-IDF + profile-aware reranking",
    version=settings.VERSION,
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Timing middleware
@app.middleware("http")
async def timing_middleware(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start) * 1000
    response.headers["X-Response-Time-Ms"] = f"{elapsed_ms:.2f}"
    return response


# Mount routes
app.include_router(router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True,
    )
