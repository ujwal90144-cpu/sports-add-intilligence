import OddsCard from "./OddsCard";
import ProbabilityBar from "./ProbabilityBar";
import { IconRefresh, IconStar } from "./Icons";

function formatKickoff(dateStr) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MatchCard({
  match,
  onToggleFavorite,
  onRefreshOdds,
  refreshing = false,
}) {
  return (
    <article className="card card-interactive match-card">
      <div className="match-card-header">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="league-tag">
            {match.sport} · {match.league}
          </span>
          <span className="ai-badge" title={`Model: ${match.model_version || "davidson-logistic-v1"}`}>
            AI Odds {match.cached ? "· Cached" : "· Live"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {onRefreshOdds && (
            <button
              type="button"
              className="favorite-btn"
              onClick={() => onRefreshOdds(match.match_id)}
              disabled={refreshing}
              title="Recalculate odds via Python AI"
              aria-label={`Recalculate odds for ${match.teams}`}
            >
              <IconRefresh />
            </button>
          )}
          {onToggleFavorite && (
            <button
              type="button"
              className={`favorite-btn ${match.is_favorite ? "is-active" : ""}`}
              onClick={() => onToggleFavorite(match)}
              title={match.is_favorite ? "Remove from favorites" : "Save to favorites"}
              aria-label={match.is_favorite ? "Remove from favorites" : "Save to favorites"}
            >
              <IconStar filled={Boolean(match.is_favorite)} />
            </button>
          )}
        </div>
      </div>

      <div className="match-teams-row">
        <div className="team-block">
          <span className="team-name">{match.teamA}</span>
          <span className="team-rating-pill tabular-nums">
            Rating {match.teamA_rating} · {match.teamA_past_wins}W
          </span>
        </div>
        <span className="vs-pill">VS</span>
        <div className="team-block right">
          <span className="team-name">{match.teamB}</span>
          <span className="team-rating-pill tabular-nums">
            Rating {match.teamB_rating} · {match.teamB_past_wins}W
          </span>
        </div>
      </div>

      <div className="match-meta-row">
        <span>Start: {formatKickoff(match.start_time)}</span>
        {match.venue && (
          <span style={{ color: "var(--text-muted)", textAlign: "right" }}>
            {match.venue}
          </span>
        )}
      </div>

      <OddsCard
        teamA={match.teamA}
        teamB={match.teamB}
        odds={match.odds}
        probabilities={match.probabilities}
      />

      <ProbabilityBar
        teamA={match.teamA}
        teamB={match.teamB}
        probabilities={match.probabilities}
      />
    </article>
  );
}
