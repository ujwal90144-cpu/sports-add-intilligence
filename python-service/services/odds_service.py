from typing import List
from app.config import settings
from models.probability_model import (
    compute_match_probabilities,
    probabilities_to_decimal_odds,
)
from models.schemas import (
    BatchMatchItem,
    BatchOddsItemResponse,
    BatchOddsResponse,
    DecimalOdds,
    OddsRequest,
    OddsResponse,
)


class OddsService:
    """Coordinates probability calculation and decimal odds formatting."""

    def generate_odds(self, payload: OddsRequest) -> OddsResponse:
        probs = compute_match_probabilities(
            team_a_rating=payload.teamA_rating,
            team_b_rating=payload.teamB_rating,
            team_a_past_wins=payload.teamA_past_wins,
            team_b_past_wins=payload.teamB_past_wins,
            sport=payload.sport,
        )
        odds_dict = probabilities_to_decimal_odds(
            probs["teamA_win_prob"],
            probs["teamB_win_prob"],
            probs["draw_prob"],
        )
        return OddsResponse(
            teamA_win_prob=probs["teamA_win_prob"],
            teamB_win_prob=probs["teamB_win_prob"],
            draw_prob=probs["draw_prob"],
            odds=DecimalOdds(**odds_dict),
        )

    def generate_batch_odds(self, items: List[BatchMatchItem]) -> BatchOddsResponse:
        results: List[BatchOddsItemResponse] = []
        for item in items:
            single = self.generate_odds(item)
            results.append(
                BatchOddsItemResponse(
                    match_id=item.match_id,
                    teamA_win_prob=single.teamA_win_prob,
                    teamB_win_prob=single.teamB_win_prob,
                    draw_prob=single.draw_prob,
                    odds=single.odds,
                )
            )
        return BatchOddsResponse(
            results=results,
            model_version=settings.model_version,
            count=len(results),
        )


odds_service = OddsService()
