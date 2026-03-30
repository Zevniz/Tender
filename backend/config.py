"""Application configuration."""

import os
from pathlib import Path


class Settings:
    """Central configuration for the procurement search backend."""

    BASE_DIR: Path = Path(__file__).resolve().parent
    DATA_DIR: Path = BASE_DIR / "data"
    ARTIFACTS_DIR: Path = BASE_DIR / "evaluation" / "artifacts"

    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Ranking weights
    BM25_WEIGHT: float = 0.4
    TFIDF_WEIGHT: float = 0.3
    PERSONALIZATION_WEIGHT: float = 0.3

    # Personalization boost caps
    CATEGORY_BOOST_MAX: float = 0.35
    BRAND_BOOST_MAX: float = 0.25
    RECENCY_BOOST_MAX: float = 0.15
    PRICE_FIT_BOOST_MAX: float = 0.10

    VERSION: str = "1.0.0"


settings = Settings()
