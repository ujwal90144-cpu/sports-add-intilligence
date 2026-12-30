from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class OddsRequest(BaseModel):
    """Input payload for dynamic odds generation."""

    teamA: str = Field(..., min_length=1, max_length=120, description="Name of Team A")
    teamB: str = Field(..., min_length=1, max_length=120, description="Name of Team B")
    teamA_rating: float = Field(..., gt=0, le=3000, description="Strength rating of Team A")
    teamB_rating: float = Field(..., gt=0, le=3000, description="Strength rating of Team B")
    teamA_past_wins: Optional[int] = Field(default=None, ge=0, description="Optional past wins for Team A")
    teamB_past_wins: Optional[int] = Field(default=None, ge=0, description="Optional past wins for Team B")
    sport: Optional[str] = Field(default=None, max_length=60, description="Optional sport name for draw calibration")

    @field_validator("teamA", "teamB")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Team name must not be blank")
        return cleaned


class DecimalOdds(BaseModel):
    """Decimal odds mapped from outcome probabilities."""

    teamA: float
    teamB: float
    draw: float


class OddsResponse(BaseModel):
    """Standard response payload returned by POST /generate-odds."""

    teamA_win_prob: float
    teamB_win_prob: float
    draw_prob: float
    odds: DecimalOdds


class BatchMatchItem(OddsRequest):
    """Single match entry inside a batch odds request."""

    match_id: Optional[int] = Field(default=None, description="Match identifier")


class BatchOddsRequest(BaseModel):
    """Batch request containing multiple matches."""

    matches: List[BatchMatchItem] = Field(..., min_length=1, max_length=100)


class BatchOddsItemResponse(OddsResponse):
    """Single match odds result inside a batch response."""

    match_id: Optional[int] = None


class BatchOddsResponse(BaseModel):
    """Batch odds response containing results and model metadata."""

    results: List[BatchOddsItemResponse]
    model_version: str
    count: int
