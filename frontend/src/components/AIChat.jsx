import { useState } from "react";
import { agentService } from "../services/agentService";
import ErrorMessage from "./ErrorMessage";
import { IconSparkles } from "./Icons";

const SUGGESTED_PROMPTS = [
  "Who is more likely to win?",
  "Which match has the closest probabilities?",
  "Which match has the most predictable outcome?",
  "Which match has the highest draw probability?",
];

export default function AIChat({ compact = false }) {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Ask me anything about live fixtures, AI-generated odds, probability gaps, or predictable outcomes. Every answer is computed directly from PostgreSQL match data and the Python probability model.",
      tools_used: [],
      referenced_matches: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendQuestion(questionText) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError("");
    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await agentService.query(trimmed);
      const botMsg = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        text: response.answer,
        intent: response.intent,
        tools_used: response.tools_used || [],
        referenced_matches: response.referenced_matches || [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setError(err.message || "AI Assistant could not analyze odds right now");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuestion(input);
  }

  return (
    <div className="card chat-panel">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: 12,
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="ai-badge">
            <IconSparkles />
            AI Odds Analyst
          </span>
          <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Grounded in Python Model Data
          </span>
        </div>
      </div>

      <div className="chat-messages" style={compact ? { maxHeight: 310 } : undefined}>
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble ${msg.role}`}>
            <div>{msg.text}</div>

            {msg.role === "assistant" && msg.tools_used?.length > 0 && (
              <div className="tool-tags">
                {msg.tools_used.map((tool) => (
                  <span key={tool} className="tool-tag">
                    {tool}
                  </span>
                ))}
              </div>
            )}

            {msg.role === "assistant" && msg.referenced_matches?.length > 0 && (
              <div
                style={{
                  marginTop: 10,
                  paddingTop: 8,
                  borderTop: "1px solid var(--border-subtle)",
                  display: "grid",
                  gap: 6,
                }}
              >
                {msg.referenced_matches.map((rm) => (
                  <div
                    key={rm.match_id}
                    className="tabular-nums"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.78rem",
                      color: "var(--text-secondary)",
                      gap: 10,
                    }}
                  >
                    <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                      {rm.teams}
                    </span>
                    <span>
                      {Number(rm.odds.teamA).toFixed(2)} / {Number(rm.odds.draw).toFixed(2)} /{" "}
                      {Number(rm.odds.teamB).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant" style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-secondary)" }}>
            <span className="spinner-inline" />
            <span>Analyzing live match probabilities...</span>
          </div>
        )}
      </div>

      <ErrorMessage message={error} />

      <div className="quick-prompts">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="pill-btn"
            disabled={loading}
            onClick={() => sendQuestion(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form className="chat-input-row" onSubmit={handleSubmit}>
        <input
          type="text"
          className="input"
          placeholder="Ask about win probabilities, close odds, or predictable outcomes..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
