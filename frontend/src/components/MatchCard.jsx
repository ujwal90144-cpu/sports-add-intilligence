import { IconClock, IconRefresh, IconStar } from "./Icons";
import OddsCard from "./OddsCard";
import ProbabilityBar from "./ProbabilityBar";
import TeamLogo from "./TeamLogo";

function formatDateAndTime(dateStr) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) {
    return { dateLabel: "TBD", timeLabel: "TBD" };
  }
  return {
    dateLabel: date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    timeLabel: date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

export default function MatchCard({
  match,
  onToggleFavorite,
  onRefreshOdds,
  refreshing = false,
  showRemoveButton = false,
}) {
  const { dateLabel, timeLabel } = formatDateAndTime(match.start_time);
  const statusLabel = (match.status || "upcoming").toUpperCase();

  return (
    <article className="card card-interactive match-card">
      <div className="match-card-header">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="league-tag">
            {match.sport} · {match.league}
          </span>
          <span className={`status-pill status-${statusLabel.toLowerCase()}`}>
            {statusLabel}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            className="ai-badge"
            title={`Model: ${match.model_version || "davidson-logistic-v1"}`}
          >
            {match.cached ? "AI Cached" : "AI Live"}
          </span>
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
          {onToggleFavorite && !showRemoveButton && (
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
        <div className="team-identity">
          <TeamLogo name={match.teamA} size={42} />
          <div className="team-block">
            <span className="team-name">{match.teamA}</span>
            <span className="team-rating-pill tabular-nums">
              Rating {match.teamA_rating} · {match.teamA_past_wins}W
            </span>
          </div>
        </div>

        <span className="vs-pill">VS</span>

        <div className="team-identity right">
          <div className="team-block right">
            <span className="team-name">{match.teamB}</span>
            <span className="team-rating-pill tabular-nums">
              Rating {match.teamB_rating} · {match.teamB_past_wins}W
            </span>
          </div>
          <TeamLogo name={match.teamB} size={42} />
        </div>
      </div>

      <div className="match-meta-row">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <IconClock />
          <span>
            {dateLabel} · {timeLabel}
          </span>
        </span>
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

      {showRemoveButton && onToggleFavorite && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            paddingTop: 6,
            borderTop: "1px solid var(--border-subtle)",
          }}
        >
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={() => onToggleFavorite(match)}
          >
            Remove from Favorites
          </button>
        </div>
      )}
    </article>
  );
}
