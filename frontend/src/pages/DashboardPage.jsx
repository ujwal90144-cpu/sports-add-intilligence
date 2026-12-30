import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AIChat from "../components/AIChat";
import DashboardLayout from "../components/DashboardLayout";
import ErrorMessage from "../components/ErrorMessage";
import LoadingSpinner from "../components/LoadingSpinner";
import MatchCard from "../components/MatchCard";
import ProbabilityBar from "../components/ProbabilityBar";
import { useMatches } from "../hooks/useMatches";
import { matchService } from "../services/matchService";

export default function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState("");
  const [overviewLoading, setOverviewLoading] = useState(true);

  const {
    matches,
    loading: matchesLoading,
    error: matchesError,
    refreshingId,
    fetchMatches,
    toggleFavorite,
    refreshSingleMatch,
  } = useMatches();

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError("");
    try {
      const data = await matchService.getDashboardOverview();
      setOverview(data);
    } catch (err) {
      setOverviewError(err.message || "Unable to fetch dashboard analytics");
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const favoriteCount = matches.filter((m) => m.is_favorite).length;
  const featuredMatches = matches.slice(0, 4);

  return (
    <DashboardLayout
      title="Analytics Overview"
      subtitle="Data -> Python Probability Model -> Node API -> Dashboard"
      favoritesCount={favoriteCount}
    >
      <ErrorMessage
        message={overviewError || matchesError}
        onRetry={() => {
          loadOverview();
          fetchMatches();
        }}
      />

      {overviewLoading && matchesLoading ? (
        <LoadingSpinner label="Connecting PostgreSQL matches with Python AI odds model..." />
      ) : (
        <>
          <section className="stats-grid tabular-nums" aria-label="Platform metrics">
            <div className="stat-card">
              <span className="stat-label">Tracked Fixtures</span>
              <span className="stat-value">
                {overview?.total_matches ?? matches.length}
              </span>
              <span className="stat-meta">Stored in PostgreSQL (no static odds)</span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Python AI Engine</span>
              <span
                className="stat-value"
                style={{
                  color: overview?.python_service?.ok ? "#34d399" : "#f87171",
                  fontSize: "1.35rem",
                }}
              >
                {overview?.python_service?.ok ? "Operational" : "Offline"}
              </span>
              <span className="stat-meta">
                Model: {overview?.python_service?.details?.model_version || "davidson-logistic-v1"}
              </span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Saved Favorites</span>
              <span className="stat-value">{favoriteCount}</span>
              <span className="stat-meta">Synced to your account</span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Most Predictable</span>
              <span className="stat-value" style={{ fontSize: "1.05rem", lineHeight: 1.3 }}>
                {overview?.most_predictable_match?.teams || "—"}
              </span>
              <span className="stat-meta">
                {overview?.most_predictable_match
                  ? `Top win prob ${(
                      Math.max(
                        overview.most_predictable_match.probabilities.teamA,
                        overview.most_predictable_match.probabilities.teamB
                      ) * 100
                    ).toFixed(1)}%`
                  : "Awaiting match computation"}
              </span>
            </div>
          </section>

          <section className="dashboard-split">
            <div className="card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 16,
                  gap: 10,
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: "1.08rem" }}>
                    AI-Generated Odds & Probability Matrix
                  </h2>
                  <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    Dynamic 3-way outcome distribution across top upcoming matches
                  </p>
                </div>
                <Link to="/matches" className="btn btn-secondary btn-sm">
                  View All
                </Link>
              </div>

              <div style={{ display: "grid", gap: 16 }}>
                {featuredMatches.map((m) => (
                  <div
                    key={m.match_id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "#0a1222",
                      border: "1px solid var(--border-subtle)",
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <strong style={{ fontSize: "0.94rem" }}>{m.teams}</strong>
                      <span className="tabular-nums" style={{ fontSize: "0.8rem", color: "var(--accent-cyan)" }}>
                        Odds: {m.odds.teamA.toFixed(2)} · {m.odds.draw.toFixed(2)} · {m.odds.teamB.toFixed(2)}
                      </span>
                    </div>
                    <ProbabilityBar
                      teamA={m.teamA}
                      teamB={m.teamB}
                      probabilities={m.probabilities}
                    />
                  </div>
                ))}
              </div>
            </div>

            <AIChat compact />
          </section>

          <section>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 14,
                gap: 12,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Featured Match Cards</h2>
                <p style={{ margin: "2px 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Live decimal odds dynamically computed from team ratings & win history
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fetchMatches({ forceRefresh: true })}
              >
                Recompute All Odds
              </button>
            </div>

            <div className="matches-grid">
              {matches.slice(0, 3).map((match) => (
                <MatchCard
                  key={match.match_id}
                  match={match}
                  onToggleFavorite={toggleFavorite}
                  onRefreshOdds={refreshSingleMatch}
                  refreshing={refreshingId === match.match_id}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
