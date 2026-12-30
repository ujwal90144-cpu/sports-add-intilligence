import { useMemo } from "react";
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
import TeamLogo from "../components/TeamLogo";
import { useMatches } from "../hooks/useMatches";

function calcEntropy(m) {
  const probs = [
    m.probabilities.teamA,
    m.probabilities.teamB,
    m.probabilities.draw,
  ];
  return probs.reduce((acc, p) => {
    const val = Math.max(Number(p), 1e-9);
    return acc - val * Math.log2(val);
  }, 0);
}

export default function AnalyticsPage() {
  const { matches, meta, loading, error, fetchMatches } = useMatches();

  const analytics = useMemo(() => {
    const sportsMap = {};
    let maxRatingGap = 0;
    let totalConf = 0;
    let totalSpread = 0;

    const rows = matches.map((m) => {
      sportsMap[m.sport] = (sportsMap[m.sport] || 0) + 1;
      const favProb = Math.max(m.probabilities.teamA, m.probabilities.teamB);
      const favName =
        m.probabilities.teamA >= m.probabilities.teamB ? m.teamA : m.teamB;
      const favOdds =
        m.probabilities.teamA >= m.probabilities.teamB
          ? m.odds.teamA
          : m.odds.teamB;
      const ratingGap = Math.abs(m.teamA_rating - m.teamB_rating);
      const probSpread = Math.abs(m.probabilities.teamA - m.probabilities.teamB);
      const entropy = calcEntropy(m);

      totalConf += favProb;
      totalSpread += probSpread;
      if (ratingGap > maxRatingGap) maxRatingGap = ratingGap;

      return {
        ...m,
        favProb,
        favName,
        favOdds,
        ratingGap,
        probSpread,
        entropy,
      };
    });

    const sportsList = Object.entries(sportsMap).sort((a, b) => b[1] - a[1]);
    const avgConfidence =
      rows.length > 0 ? ((totalConf / rows.length) * 100).toFixed(1) : "0.0";
    const avgSpread =
      rows.length > 0 ? ((totalSpread / rows.length) * 100).toFixed(1) : "0.0";
    const cacheRate =
      meta.total > 0 ? Math.round((meta.cache_hits / meta.total) * 100) : 0;

    return {
      rows: rows.sort((a, b) => b.favProb - a.favProb),
      sportsList,
      avgConfidence,
      avgSpread,
      maxRatingGap,
      cacheRate,
    };
  }, [matches, meta]);

  return (
    <DashboardLayout
      title="Odds Analytics"
      subtitle="Sport distribution, certainty metrics, and Python model performance"
    >
      <ErrorMessage message={error} onRetry={() => fetchMatches()} />

      {loading ? (
        <LoadingSpinner label="Aggregating live probability telemetry..." />
      ) : (
        <>
          <section className="stats-grid">
            <DashboardCard
              label="Analyzed Fixtures"
              value={matches.length}
              meta="Filtered by active navbar scope"
              icon={<IconMatches />}
              tone="blue"
            />
            <DashboardCard
              label="Avg Favorite Prob"
              value={`${analytics.avgConfidence}%`}
              meta="Mean top outcome probability"
              icon={<IconPredictions />}
              tone="green"
            />
            <DashboardCard
              label="Avg Win Margin"
              value={`${analytics.avgSpread}%`}
              meta={`Max rating gap: ${analytics.maxRatingGap} pts`}
              icon={<IconAnalytics />}
              tone="cyan"
            />
            <DashboardCard
              label="Cache Efficiency"
              value={`${analytics.cacheRate}%`}
              meta={`${meta.cache_hits} cached · ${meta.model_calls} computed`}
              icon={<IconSparkles />}
              tone="amber"
            />
          </section>

          <section className="dashboard-split">
            <div className="card">
              <h2 style={{ margin: "0 0 6px", fontSize: "1.06rem" }}>
                Fixtures by Sport
              </h2>
              <p
                style={{
                  margin: "0 0 18px",
                  fontSize: "0.8rem",
                  color: "var(--text-secondary)",
                }}
              >
                Distribution of active database matches across covered sports
              </p>

              <div style={{ display: "grid", gap: 14 }}>
                {analytics.sportsList.map(([sportName, count]) => {
                  const pct =
                    matches.length > 0
                      ? Math.round((count / matches.length) * 100)
                      : 0;
                  return (
                    <div key={sportName} className="tabular-nums">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.86rem",
                          marginBottom: 6,
                        }}
                      >
                        <strong>{sportName}</strong>
                        <span style={{ color: "var(--text-secondary)" }}>
                          {count} matches ({pct}%)
                        </span>
                      </div>
                      <div className="analytics-bar-track">
                        <div
                          className="analytics-bar-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <h2 style={{ margin: "0 0 6px", fontSize: "1.06rem" }}>
                Model Architecture Summary
              </h2>
              <p
                style={{
                  margin: "0 0 16px",
                  fontSize: "0.8rem",
                  color: "var(--text-secondary)",
                }}
              >
                Mathematical specification powering dynamic odds generation
              </p>
              <div style={{ display: "grid", gap: 10 }}>
                <div className="analytics-kv">
                  <span>Algorithm</span>
                  <strong>Davidson Bradley-Terry Logistic</strong>
                </div>
                <div className="analytics-kv">
                  <span>Model Version</span>
                  <strong>davidson-logistic-v1</strong>
                </div>
                <div className="analytics-kv">
                  <span>Input Features</span>
                  <strong>Ratings + Past Wins + Sport</strong>
                </div>
                <div className="analytics-kv">
                  <span>Odds Formula</span>
                  <strong>1 / Normalized Outcome Prob</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <h2 style={{ margin: "0 0 6px", fontSize: "1.08rem" }}>
              Certainty & Entropy Leaderboard
            </h2>
            <p
              style={{
                margin: "0 0 16px",
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
              }}
            >
              Lower Shannon entropy indicates higher outcome predictability
            </p>

            <div className="table-wrap" style={{ border: "none" }}>
              <table className="matches-table tabular-nums">
                <thead>
                  <tr>
                    <th>Matchup</th>
                    <th>Projected Favorite</th>
                    <th>Confidence</th>
                    <th>Decimal Odds</th>
                    <th>Rating Gap</th>
                    <th>Entropy</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.rows.map((r) => (
                    <tr key={r.match_id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ display: "flex", alignItems: "center" }}>
                            <TeamLogo name={r.teamA} size={26} />
                            <div style={{ marginLeft: -6 }}>
                              <TeamLogo name={r.teamB} size={26} />
                            </div>
                          </div>
                          <div>
                            <strong style={{ display: "block" }}>{r.teams}</strong>
                            <span style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                              {r.sport} · {r.league}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="ai-badge">{r.favName}</span>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="mini-bar-track">
                            <div
                              className="mini-bar-fill"
                              style={{ width: `${(r.favProb * 100).toFixed(0)}%` }}
                            />
                          </div>
                          <span>{(r.favProb * 100).toFixed(1)}%</span>
                        </div>
                      </td>
                      <td>{Number(r.favOdds).toFixed(2)}</td>
                      <td>{r.ratingGap} pts</td>
                      <td style={{ color: "var(--accent-cyan)" }}>
                        {r.entropy.toFixed(2)} bits
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
