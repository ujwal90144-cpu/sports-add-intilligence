from fastapi import APIRouter, HTTPException
from app.config import settings
from models.schemas import BatchOddsRequest, BatchOddsResponse, OddsRequest, OddsResponse
from services.odds_service import odds_service

router = APIRouter()


@router.get("/health")
def health_check():
    """Health check endpoint for Docker and Node.js service monitoring."""
    return {
        "status": "ok",
        "service": "python-odds-ai",
        "model_version": settings.model_version,
    }


@router.get("/model-info")
def model_info():
    """Describe the mathematical model parameters powering odds generation."""
    return {
        "model_version": settings.model_version,
        "algorithm": "Davidson Bradley-Terry Logistic 3-Outcome Probability Model",
        "rating_scale_factor": settings.rating_scale_factor,
        "past_wins_weight": settings.past_wins_weight,
        "min_probability_floor": settings.min_probability,
    }


@router.post("/generate-odds", response_model=OddsResponse)
def generate_odds(payload: OddsRequest):
    """Dynamically calculate normalized win/draw probabilities and decimal odds."""
    if payload.teamA.lower() == payload.teamB.lower():
        raise HTTPException(status_code=400, detail="teamA and teamB must be distinct")
    return odds_service.generate_odds(payload)


@router.post("/generate-odds/batch", response_model=BatchOddsResponse)
def generate_odds_batch(payload: BatchOddsRequest):
    """Batch endpoint to compute odds for multiple matches in one round-trip."""
    for item in payload.matches:
        if item.teamA.lower() == item.teamB.lower():
            raise HTTPException(
                status_code=400,
                detail=f"teamA and teamB must be distinct (match_id={item.match_id})",
            )
    return odds_service.generate_batch_odds(payload.matches)
