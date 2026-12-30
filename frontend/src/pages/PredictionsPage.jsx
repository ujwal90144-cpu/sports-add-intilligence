import { useMemo, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import ErrorMessage from "../components/ErrorMessage";
import { IconRefresh } from "../components/Icons";
import LoadingSpinner from "../components/LoadingSpinner";
import OddsCard from "../components/OddsCard";
import ProbabilityBar from "../components/ProbabilityBar";
import TeamLogo from "../components/TeamLogo";
import { useMatches } from "../hooks/useMatches";

export default function PredictionsPage() {
  const {
    matches,
    loading,
    refreshingId,
    error,
    fetchMatches,
    refreshSingleMatch,
  } = useMatches();
  const [sortBy, setSortBy] = useState("confidence");

  const sortedMatches = useMemo(() => {
    const list = [...matches];
    if (sortBy === "confidence") {
      return list.sort(
        (a, b) =>
          Math.max(b.probabilities.teamA, b.probabilities.teamB) -
          Math.max(a.probabilities.teamA, a.probabilities.teamB)
      );
    }
    if (sortBy === "closest") {
      return list.sort(
        (a, b) =>
          Math.abs(a.probabilities.teamA - a.probabilities.teamB) -
          Math.abs(b.probabilities.teamA - b.probabilities.teamB)
      );
    }
    return list.sort((a, b) => b.probabilities.draw - a.probabilities.draw);
  }, [matches, sortBy]);

  return (
    <DashboardLayout
      title="AI Predictions"
      subtitle="Outcome probabilities, rating comparisons, model factors, and explanations"
    >
      <div className="toolbar">
        <div className="filter-pills" role="group" aria-label="Sort predictions">
          <button
            type="button"
            className={`pill-btn ${sortBy === "confidence" ? "active" : ""}`}
            onClick={() => setSortBy("confidence")}
          >
            Highest Confidence
          </button>
          <button
            type="button"
            className={`pill-btn ${sortBy === "closest" ? "active" : ""}`}
            onClick={() => setSortBy("closest")}
          >
            Closest Matchups
          </button>
          <button
            type="button"
            className={`pill-btn ${sortBy === "draw" ? "active" : ""}`}
            onClick={() => setSortBy("draw")}
          >
            Highest Draw Probability
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => fetchMatches({ forceRefresh: true })}
          disabled={loading}
        >
          Re-run Python Model
        </button>
      </div>

      <ErrorMessage message={error} onRetry={() => fetchMatches()} />

      {loading ? (
        <LoadingSpinner label="Computing probability distributions across fixtures..." />
      ) : sortedMatches.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "44px 20px" }}>
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>
            No fixtures found for the current search or sport filter.
          </p>
        </div>
      ) : (
        <div className="matches-grid">
          {sortedMatches.map((m) => {
            const favIsA = m.probabilities.teamA >= m.probabilities.teamB;
            const projectedWinner = favIsA ? m.teamA : m.teamB;
            const confidencePct = (
              Math.max(m.probabilities.teamA, m.probabilities.teamB) * 100
            ).toFixed(1);
            const ratingDelta = Math.abs(m.teamA_rating - m.teamB_rating);
            const explanation = m.ai_explanation;
            const updatedAt = m.generated_at
              ? new Date(m.generated_at).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "Unavailable";

            return (
              <article key={m.match_id} className="card card-interactive match-card">
                <div className="match-card-header">
                  <span className="league-tag">
                    {m.sport} · {m.league}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span className="ai-badge tabular-nums">
                      Pick: {projectedWinner} ({confidencePct}%)
                    </span>
                    <button
                      type="button"
                      className="favorite-btn"
                      onClick={() => refreshSingleMatch(m.match_id)}
                      disabled={refreshingId === m.match_id}
                      title="Recalculate prediction via Python AI"
                      aria-label={`Recalculate prediction for ${m.teams}`}
                    >
                      <IconRefresh />
                    </button>
                  </div>
                </div>

                <div className="match-teams-row">
                  <div className="team-identity">
                    <TeamLogo name={m.teamA} size={38} />
                    <div className="team-block">
                      <span className="team-name">{m.teamA}</span>
                      <span className="team-rating-pill tabular-nums">
                        Rating {m.teamA_rating} ·{" "}
                        {m.teamA_past_wins !== null && m.teamA_past_wins !== undefined
                          ? `${m.teamA_past_wins}W`
                          : "Wins N/A"}
                      </span>
                    </div>
                  </div>
                  <span className="vs-pill">VS</span>
                  <div className="team-identity right">
                    <div className="team-block right">
                      <span className="team-name">{m.teamB}</span>
                      <span className="team-rating-pill tabular-nums">
                        Rating {m.teamB_rating} ·{" "}
                        {m.teamB_past_wins !== null && m.teamB_past_wins !== undefined
                          ? `${m.teamB_past_wins}W`
                          : "Wins N/A"}
                      </span>
                    </div>
                    <TeamLogo name={m.teamB} size={38} />
                  </div>
                </div>

                <ProbabilityBar
                  teamA={m.teamA}
                  teamB={m.teamB}
                  probabilities={m.probabilities}
                />

                <OddsCard
                  teamA={m.teamA}
                  teamB={m.teamB}
                  odds={m.odds}
                  probabilities={m.probabilities}
                />

                {explanation && (
                  <div className="ai-explanation-box">
                    <div className="ai-explanation-header">
                      <strong>AI Explanation</strong>
                      <span className="tabular-nums">Delta: {ratingDelta} pts</span>
                    </div>
                    <p className="ai-explanation-summary">{explanation.summary}</p>
                    <ul className="ai-explanation-factors">
                      {(explanation.factors_used || []).map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <div className="ai-explanation-disclaimer">
                      Generated {updatedAt} · {explanation.disclaimer}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
