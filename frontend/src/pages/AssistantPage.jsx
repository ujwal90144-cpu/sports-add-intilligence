import { useEffect, useState } from "react";
import AIChat from "../components/AIChat";
import DashboardLayout from "../components/DashboardLayout";
import { agentService } from "../services/agentService";

export default function AssistantPage() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    agentService
      .getHistory()
      .then((rows) => setHistory(rows))
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      title="AI Odds Assistant"
      subtitle="Tool-calling intelligence grounded strictly in live match probabilities"
    >
      <div className="dashboard-split">
        <AIChat />

        <div className="card">
          <h2 style={{ margin: "0 0 6px", fontSize: "1.05rem" }}>
            How the AI Agent Reasons
          </h2>
          <p style={{ margin: "0 0 16px", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            The agent inspects live PostgreSQL matches paired with Python probability outputs via analytical tools rather than inventing predictions.
          </p>

          <div style={{ display: "grid", gap: 10, marginBottom: 22 }}>
            {[
              {
                name: "fetch_live_matches_with_odds",
                desc: "Queries live fixtures and Python-computed decimal odds.",
              },
              {
                name: "find_closest_odds_matches",
                desc: "Ranks matches by smallest win probability spread.",
              },
              {
                name: "find_most_predictable_matches",
                desc: "Uses Shannon entropy & favorite probability to rank certainty.",
              },
              {
                name: "lookup_specific_team_or_match",
                desc: "Extracts team/league entities directly from your question.",
              },
            ].map((tool) => (
              <div
                key={tool.name}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "#0a1222",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div className="tool-tag" style={{ display: "inline-block", marginBottom: 4 }}>
                  {tool.name}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  {tool.desc}
                </div>
              </div>
            ))}
          </div>

          <h3 style={{ margin: "0 0 10px", fontSize: "0.95rem" }}>Recent Queries</h3>
          {history.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-muted)" }}>
              Your recent assistant questions will appear here.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 8, maxHeight: 210, overflowY: "auto" }}>
              {history.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    background: "var(--bg-subtle)",
                    fontSize: "0.8rem",
                  }}
                >
                  <strong style={{ display: "block", marginBottom: 3 }}>{item.query}</strong>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {item.answer.slice(0, 120)}
                    {item.answer.length > 120 ? "..." : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
