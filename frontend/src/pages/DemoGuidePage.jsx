import { useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import ErrorMessage from "../components/ErrorMessage";
import api from "../services/api";
import { agentService } from "../services/agentService";
import { matchService } from "../services/matchService";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Platform & Pipeline",
    summary:
      "Data (PostgreSQL) → Model (Python FastAPI) → API (Node.js Express) → UI (React). Odds are never hardcoded in database rows.",
    link: "/dashboard",
    actionLabel: "Open Dashboard",
  },
  {
    step: "02",
    title: "Authentication & Security",
    summary:
      "Passwords use bcrypt salting, sessions use signed JWT bearer tokens, password reset links use SHA-256 single-use expiring tokens, and auth endpoints enforce rate limiting.",
    link: "/profile",
    actionLabel: "Inspect Session",
  },
  {
    step: "03",
    title: "Database Matches & Python Odds",
    summary:
      "PostgreSQL stores team ratings and win counts. Node.js batches calls to Python /generate-odds/batch, caches results in odds_cache, and attaches AI explanations.",
    link: "/matches",
    actionLabel: "Explore Matches",
  },
  {
    step: "04",
    title: "AI Predictions & Agent",
    summary:
      "Probabilities are normalized across 3-way outcomes using the Davidson Bradley-Terry logistic formula, and the tool-calling AI Agent answers questions from live match data.",
    link: "/assistant",
    actionLabel: "Open AI Assistant",
  },
];

export default function DemoGuidePage() {
  const [healthResult, setHealthResult] = useState(null);
  const [sampleMatch, setSampleMatch] = useState(null);
  const [agentSample, setAgentSample] = useState(null);
  const [runningProbe, setRunningProbe] = useState(false);
  const [probeError, setProbeError] = useState("");

  async function runLivePipelineCheck() {
    setRunningProbe(true);
    setProbeError("");
    try {
      const [healthRes, matchesRes, agentRes] = await Promise.all([
        api.get("/health"),
        matchService.getMatches(),
        agentService.query("Which match has the closest probabilities?"),
      ]);
      setHealthResult(healthRes.data);
      const list = matchesRes.matches || [];
      setSampleMatch(list[0] || null);
      setAgentSample(agentRes);
    } catch (err) {
      setProbeError(err.message || "Live pipeline check failed");
    } finally {
      setRunningProbe(false);
    }
  }

  return (
    <DashboardLayout
      title="Platform Tour & Architecture"
      subtitle="AI Pulse — See the game through intelligence"
    >
      <div className="card" style={{ marginBottom: 22 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <span className="ai-badge" style={{ marginBottom: 8 }}>
              Interactive Demonstration Flow
            </span>
            <h2 style={{ margin: "4px 0 8px", fontSize: "1.25rem" }}>
              End-to-End Live Verification
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Run a live diagnostic across PostgreSQL, Node.js Express, the Python probability service, and the AI Agent in one click.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={runLivePipelineCheck}
            disabled={runningProbe}
          >
            {runningProbe ? "Testing Live Services..." : "Run Live Pipeline Test"}
          </button>
        </div>

        <ErrorMessage message={probeError} />

        {healthResult && (
          <div
            style={{
              marginTop: 18,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 12,
            }}
          >
            <div className="analytics-kv">
              <span>PostgreSQL Connection</span>
              <strong style={{ color: healthResult.database?.ok ? "#34d399" : "#f87171" }}>
                {healthResult.database?.ok ? "Connected" : "Unavailable"}
              </strong>
            </div>
            <div className="analytics-kv">
              <span>Python AI Service</span>
              <strong style={{ color: healthResult.python_service?.ok ? "#34d399" : "#f87171" }}>
                {healthResult.python_service?.ok
                  ? healthResult.python_service.details?.model_version || "Operational"
                  : "Offline"}
              </strong>
            </div>
            {sampleMatch && (
              <div className="analytics-kv">
                <span>Live Computed Odds ({sampleMatch.teams})</span>
                <strong className="tabular-nums">
                  {sampleMatch.odds.teamA.toFixed(2)} / {sampleMatch.odds.draw.toFixed(2)} /{" "}
                  {sampleMatch.odds.teamB.toFixed(2)}
                </strong>
              </div>
            )}
          </div>
        )}

        {agentSample && (
          <div className="ai-explanation-box" style={{ marginTop: 14 }}>
            <div className="ai-explanation-header">
              <strong>Live AI Agent Response (&ldquo;Which match has the closest probabilities?&rdquo;)</strong>
              <span>Tools: {(agentSample.tools_used || []).join(", ")}</span>
            </div>
            <p className="ai-explanation-summary" style={{ marginBottom: 0 }}>
              {agentSample.answer}
            </p>
          </div>
        )}
      </div>

      <div className="matches-grid">
        {PIPELINE_STEPS.map((item) => (
          <article key={item.step} className="card match-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="league-tag">Step {item.step}</span>
            </div>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>{item.title}</h3>
            <p style={{ margin: 0, fontSize: "0.87rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              {item.summary}
            </p>
            <div style={{ marginTop: "auto", paddingTop: 8 }}>
              <Link to={item.link} className="btn btn-secondary btn-sm">
                {item.actionLabel}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </DashboardLayout>
  );
}
