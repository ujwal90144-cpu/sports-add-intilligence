import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    """Configuration values loaded from environment variables."""

    host: str = os.getenv("PYTHON_HOST", "0.0.0.0")
    port: int = int(os.getenv("PYTHON_PORT", "8000"))
    model_version: str = os.getenv("MODEL_VERSION", "davidson-logistic-v1")
    rating_scale_factor: float = float(os.getenv("RATING_SCALE_FACTOR", "11.5"))
    past_wins_weight: float = float(os.getenv("PAST_WINS_WEIGHT", "0.18"))
    min_probability: float = 0.01


settings = Settings()
