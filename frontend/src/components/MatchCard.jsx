import { useState } from "react";
import { IconClock, IconInfo, IconRefresh, IconStar } from "./Icons";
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

function formatUpdatedTime(dateStr) {
  if (!dateStr) return "Unavailable";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPastWins(wins) {
  if (wins === null || wins === undefined) return "Wins N/A";
  return `${wins}W`;
}

export default function MatchCard({
  match,
  onToggleFavorite,
  onRefreshOdds,
  refreshing = false,
  showRemoveButton = false,
}) {
  const [showExplanation, setShowExplanation] = useState(false);
  const { dateLabel, timeLabel } = formatDateAndTime(match.start_time);
  const statusLabel = (match.status || "upcoming").toUpperCase();
  const explanation = match.ai_explanation;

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
              Rating {match.teamA_rating} · {formatPastWins(match.teamA_past_wins)}
            </span>
          </div>
        </div>

        <span className="vs-pill">VS</span>

        <div className="team-identity right">
          <div className="team-block right">
            <span className="team-name">{match.teamB}</span>
            <span className="team-rating-pill tabular-nums">
              Rating {match.teamB_rating} · {formatPastWins(match.teamB_past_wins)}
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
        <span style={{ color: "var(--text-muted)", textAlign: "right" }}>
          {match.venue || "Venue TBD"}
        </span>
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

      <div className="match-card-footer-row">
        <span className="tabular-nums" style={{ fontSize: "0.73rem", color: "var(--text-muted)" }}>
          Updated {formatUpdatedTime(match.generated_at)}
        </span>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {explanation && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowExplanation((prev) => !prev)}
              aria-expanded={showExplanation}
            >
              <IconInfo />
              <span>{showExplanation ? "Hide Reasoning" : "AI Reasoning"}</span>
            </button>
          )}
          {showRemoveButton && onToggleFavorite && (
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => onToggleFavorite(match)}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      {showExplanation && explanation && (
        <div className="ai-explanation-box">
          <div className="ai-explanation-header">
            <strong>Model Explanation</strong>
            <span className="tabular-nums">
              {explanation.rating_comparison?.leader === "Even"
                ? "Even Rating"
                : `${explanation.rating_comparison?.leader} +${explanation.rating_comparison?.difference} pts`}
            </span>
          </div>
          <p className="ai-explanation-summary">{explanation.summary}</p>
          <ul className="ai-explanation-factors">
            {(explanation.factors_used || []).map((factor) => (
              <li key={factor}>{factor}</li>
            ))}
          </ul>
          <div className="ai-explanation-disclaimer">
            {explanation.disclaimer}
          </div>
        </div>
      )}
    </article>
  );
}
