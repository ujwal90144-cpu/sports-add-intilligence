import MatchCard from "./MatchCard";
import { IconStar } from "./Icons";
import TeamLogo from "./TeamLogo";

function formatDate(dateStr) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MatchList({
  matches,
  viewMode = "cards",
  onToggleFavorite,
  onRefreshOdds,
  refreshingId = null,
}) {
  if (!matches || matches.length === 0) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "44px 20px" }}>
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          No matches match your current filter criteria.
        </p>
      </div>
    );
  }

  if (viewMode === "table") {
    return (
      <div className="table-wrap">
        <table className="matches-table tabular-nums">
          <thead>
            <tr>
              <th>Fixture</th>
              <th>League</th>
              <th>Start</th>
              <th>Team A Odds</th>
              <th>Draw</th>
              <th>Team B Odds</th>
              <th>AI Confidence</th>
              <th>Save</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m) => {
              const favProb = Math.max(m.probabilities.teamA, m.probabilities.teamB);
              const favName =
                m.probabilities.teamA >= m.probabilities.teamB ? m.teamA : m.teamB;
              return (
                <tr key={m.match_id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <TeamLogo name={m.teamA} size={28} />
                        <div style={{ marginLeft: -6 }}>
                          <TeamLogo name={m.teamB} size={28} />
                        </div>
                      </div>
                      <div>
                        <strong style={{ display: "block" }}>{m.teams}</strong>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          Ratings: {m.teamA_rating} vs {m.teamB_rating}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="league-tag">
                      {m.sport} · {m.league}
                    </span>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {formatDate(m.start_time)}
                  </td>
                  <td>
                    <strong>{Number(m.odds.teamA).toFixed(2)}</strong>{" "}
                    <span style={{ fontSize: "0.75rem", color: "#60a5fa" }}>
                      ({(m.probabilities.teamA * 100).toFixed(1)}%)
                    </span>
                  </td>
                  <td>
                    <strong>{Number(m.odds.draw).toFixed(2)}</strong>{" "}
                    <span style={{ fontSize: "0.75rem", color: "#fbbf24" }}>
                      ({(m.probabilities.draw * 100).toFixed(1)}%)
                    </span>
                  </td>
                  <td>
                    <strong>{Number(m.odds.teamB).toFixed(2)}</strong>{" "}
                    <span style={{ fontSize: "0.75rem", color: "#34d399" }}>
                      ({(m.probabilities.teamB * 100).toFixed(1)}%)
                    </span>
                  </td>
                  <td>
                    <span className="ai-badge">
                      {favName} {(favProb * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td>
                    {onToggleFavorite && (
                      <button
                        type="button"
                        className={`favorite-btn ${m.is_favorite ? "is-active" : ""}`}
                        onClick={() => onToggleFavorite(m)}
                        aria-label="Toggle favorite"
                      >
                        <IconStar filled={Boolean(m.is_favorite)} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="matches-grid">
      {matches.map((match) => (
        <MatchCard
          key={match.match_id}
          match={match}
          onToggleFavorite={onToggleFavorite}
          onRefreshOdds={onRefreshOdds}
          refreshing={refreshingId === match.match_id}
        />
      ))}
    </div>
  );
}
