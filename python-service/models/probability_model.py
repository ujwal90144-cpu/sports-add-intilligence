import math
from typing import Dict, Optional, Tuple
from app.config import settings

# Sport-specific draw tendency parameter (nu) in the Davidson 3-outcome model.
# Higher values increase draw likelihood when teams are closely rated.
SPORT_DRAW_PARAMS: Dict[str, float] = {
    "football": 0.36,
    "soccer": 0.36,
    "ice hockey": 0.26,
    "hockey": 0.26,
    "cricket": 0.16,
    "basketball": 0.10,
    "tennis": 0.08,
}


def _resolve_scale_factor(rating_a: float, rating_b: float) -> float:
    """Adapt scale factor smoothly whether ratings use 0-100 scale or Elo (1000-2500)."""
    if max(rating_a, rating_b) > 200.0:
        return settings.rating_scale_factor * 20.0
    return settings.rating_scale_factor


def _resolve_draw_param(sport: Optional[str]) -> float:
    if not sport:
        return 0.36
    return SPORT_DRAW_PARAMS.get(sport.strip().lower(), 0.30)


def _normalize_with_floor(
    raw_a: float, raw_b: float, raw_d: float, min_prob: float
) -> Tuple[float, float, float]:
    """Clamp probabilities to avoid division-by-zero odds and normalize to sum exactly to 1.0."""
    probs = [max(raw_a, min_prob), max(raw_b, min_prob), max(raw_d, min_prob)]
    total = sum(probs)
    p_a = round(probs[0] / total, 4)
    p_b = round(probs[1] / total, 4)
    p_d = round(1.0 - p_a - p_b, 4)

    # Adjust largest outcome by any 0.0001 rounding drift if needed
    if p_d < min_prob:
        deficit = round(min_prob - p_d, 4)
        p_d = min_prob
        if p_a >= p_b:
            p_a = round(p_a - deficit, 4)
        else:
            p_b = round(p_b - deficit, 4)

    return p_a, p_b, p_d


def compute_match_probabilities(
    team_a_rating: float,
    team_b_rating: float,
    team_a_past_wins: Optional[int] = None,
    team_b_past_wins: Optional[int] = None,
    sport: Optional[str] = None,
) -> Dict[str, float]:
    """
    Calculate normalized 3-way probabilities (Team A win, Team B win, Draw)
    using a Davidson Bradley-Terry logistic model driven by team ratings and
    optional historical wins differential.
    """
    scale = _resolve_scale_factor(team_a_rating, team_b_rating)
    rating_component = (team_a_rating - team_b_rating) / scale

    form_component = 0.0
    if team_a_past_wins is not None and team_b_past_wins is not None:
        wins_diff = team_a_past_wins - team_b_past_wins
        form_component = settings.past_wins_weight * math.tanh(wins_diff / 10.0)

    # Clamp exponent to avoid overflow on extreme inputs
    logit = max(min(rating_component + form_component, 8.0), -8.0)

    strength_a = math.exp(logit / 2.0)
    strength_b = math.exp(-logit / 2.0)
    draw_nu = _resolve_draw_param(sport)
    draw_weight = draw_nu * math.sqrt(strength_a * strength_b)

    partition = strength_a + strength_b + draw_weight
    raw_a = strength_a / partition
    raw_b = strength_b / partition
    raw_d = draw_weight / partition

    p_a, p_b, p_d = _normalize_with_floor(
        raw_a, raw_b, raw_d, settings.min_probability
    )

    return {
        "teamA_win_prob": p_a,
        "teamB_win_prob": p_b,
        "draw_prob": p_d,
    }


def probabilities_to_decimal_odds(
    team_a_prob: float, team_b_prob: float, draw_prob: float
) -> Dict[str, float]:
    """Convert normalized probabilities into decimal odds (1 / probability)."""
    return {
        "teamA": round(1.0 / max(team_a_prob, settings.min_probability), 2),
        "teamB": round(1.0 / max(team_b_prob, settings.min_probability), 2),
        "draw": round(1.0 / max(draw_prob, settings.min_probability), 2),
    }
