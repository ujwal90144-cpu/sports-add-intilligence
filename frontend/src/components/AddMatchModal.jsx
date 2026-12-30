import { useState } from "react";
import ErrorMessage from "./ErrorMessage";

function formatLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildInitialForm() {
  return {
    sport: "Football",
    league: "Premier League",
    teamA: "",
    teamB: "",
    teamA_rating: 82,
    teamB_rating: 76,
    teamA_past_wins: 18,
    teamB_past_wins: 14,
    venue: "",
    start_time: formatLocalDateTimeInput(new Date(Date.now() + 86400000)),
  };
}

export default function AddMatchModal({ isOpen, onClose, onCreate }) {
  const [form, setForm] = useState(buildInitialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onCreate({
        ...form,
        teamA_rating: Number(form.teamA_rating),
        teamB_rating: Number(form.teamB_rating),
        teamA_past_wins: Number(form.teamA_past_wins),
        teamB_past_wins: Number(form.teamB_past_wins),
        start_time: new Date(form.start_time).toISOString(),
      });
      setForm(buildInitialForm());
      onClose();
    } catch (err) {
      setError(err.message || "Unable to create match");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add New Match">
      <div className="modal-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Add Fixture</h2>
            <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              Stored without odds — Python AI computes odds dynamically from ratings.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Sport</label>
              <select
                className="select"
                value={form.sport}
                onChange={(e) => updateField("sport", e.target.value)}
              >
                <option value="Football">Football</option>
                <option value="Basketball">Basketball</option>
                <option value="Cricket">Cricket</option>
                <option value="Ice Hockey">Ice Hockey</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">League</label>
              <input
                className="input"
                value={form.league}
                onChange={(e) => updateField("league", e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team A</label>
              <input
                className="input"
                placeholder="e.g. Tottenham"
                value={form.teamA}
                onChange={(e) => updateField("teamA", e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team B</label>
              <input
                className="input"
                placeholder="e.g. Newcastle"
                value={form.teamB}
                onChange={(e) => updateField("teamB", e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team A Rating (1-100)</label>
              <input
                type="number"
                min="1"
                max="3000"
                className="input"
                value={form.teamA_rating}
                onChange={(e) => updateField("teamA_rating", e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team B Rating (1-100)</label>
              <input
                type="number"
                min="1"
                max="3000"
                className="input"
                value={form.teamB_rating}
                onChange={(e) => updateField("teamB_rating", e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team A Past Wins</label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.teamA_past_wins}
                onChange={(e) => updateField("teamA_past_wins", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team B Past Wins</label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.teamB_past_wins}
                onChange={(e) => updateField("teamB_past_wins", e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Start Time</label>
              <input
                type="datetime-local"
                className="input"
                value={form.start_time}
                onChange={(e) => updateField("start_time", e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Venue (Optional)</label>
              <input
                className="input"
                placeholder="Stadium name"
                value={form.venue}
                onChange={(e) => updateField("venue", e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Computing Odds..." : "Save & Generate AI Odds"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
