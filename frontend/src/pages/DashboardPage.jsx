import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AIChat from "../components/AIChat";
import DashboardCard from "../components/DashboardCard";
import DashboardLayout from "../components/DashboardLayout";
import ErrorMessage from "../components/ErrorMessage";
import {
  IconAnalytics,
  IconMatches,
  IconPredictions,
  IconSparkles,
} from "../components/Icons";
import LoadingSpinner from "../components/LoadingSpinner";
import MatchCard from "../components/MatchCard";
import ProbabilityBar from "../components/ProbabilityBar";
import TeamLogo from "../components/TeamLogo";
import { useMatches } from "../hooks/useMatches";
import { matchService } from "../services/matchService";

export default function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState("");
  const [overviewLoading, setOverviewLoading] = useState(true);

  const {
    matches,
    meta,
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

  const favoriteCount = overview?.favorites_count;
  const featuredMatches = matches.slice(0, 4);

  const computedAvgConfidence =
    matches.length > 0
      ? (
          (matches.reduce(
            (acc, m) =>
              acc + Math.max(m.probabilities.teamA, m.probabilities.teamB),
            0
          ) /
            matches.length) *
          100
        ).toFixed(1)
      : "0.0";

  return (
    <DashboardLayout
      title="Analytics Dashboard"
      subtitle="PostgreSQL Fixtures → Python Probability Engine → Node REST API → Live UI"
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
          <section className="stats-grid" aria-label="Platform metrics">
            <DashboardCard
              label="Total Matches"
              value={overview?.total_matches ?? matches.length}
              meta="Stored in PostgreSQL (no static odds)"
              icon={<IconMatches />}
              tone="blue"
            />
            <DashboardCard
              label="Upcoming Matches"
              value={overview?.upcoming_matches ?? matches.length}
              meta="Active schedule ready for modeling"
              icon={<IconAnalytics />}
              tone="cyan"
            />
            <DashboardCard
              label="AI Predictions Generated"
              value={overview?.ai_predictions_generated ?? matches.length}
              meta={`${meta.model_calls} live calls · ${meta.cache_hits} cached`}
              icon={<IconSparkles />}
              tone="green"
            />
            <DashboardCard
              label="Avg Model Confidence"
              value={`${overview?.average_model_confidence ?? computedAvgConfidence}%`}
              meta={
                overview?.python_service?.ok
                  ? "Python AI Engine Operational"
                  : "Python Service Check Needed"
              }
              icon={<IconPredictions />}
              tone={overview?.python_service?.ok ? "green" : "amber"}
            />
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
                    AI Prediction Visualization
                  </h2>
                  <p
                    style={{
                      margin: "2px 0 0",
                      fontSize: "0.8rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Dynamic 3-way outcome probabilities and decimal odds
                  </p>
                </div>
                <Link to="/predictions" className="btn btn-secondary btn-sm">
                  Full Predictions
                </Link>
              </div>

              <div style={{ display: "grid", gap: 14 }}>
                {featuredMatches.length === 0 ? (
                  <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                    No fixtures match the active navbar search or sport filter.
                  </p>
                ) : (
                  featuredMatches.map((m) => (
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
                          gap: 10,
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ display: "flex", alignItems: "center" }}>
                            <TeamLogo name={m.teamA} size={26} />
                            <div style={{ marginLeft: -6 }}>
                              <TeamLogo name={m.teamB} size={26} />
                            </div>
                          </div>
                          <strong style={{ fontSize: "0.94rem" }}>{m.teams}</strong>
                        </div>
                        <span
                          className="tabular-nums"
                          style={{ fontSize: "0.8rem", color: "var(--accent-cyan)" }}
                        >
                          Odds: {m.odds.teamA.toFixed(2)} · {m.odds.draw.toFixed(2)} ·{" "}
                          {m.odds.teamB.toFixed(2)}
                        </span>
                      </div>
                      <ProbabilityBar
                        teamA={m.teamA}
                        teamB={m.teamB}
                        probabilities={m.probabilities}
                      />
                    </div>
                  ))
                )}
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
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "1.1rem" }}>
                  Featured Matches & Dynamic Odds
                </h2>
                <p
                  style={{
                    margin: "2px 0 0",
                    fontSize: "0.82rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Live decimal odds calculated dynamically from team ratings & win history
                </p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Link to="/matches" className="btn btn-ghost btn-sm">
                  All Matches
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fetchMatches({ forceRefresh: true })}
                >
                  Recompute Odds
                </button>
              </div>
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
