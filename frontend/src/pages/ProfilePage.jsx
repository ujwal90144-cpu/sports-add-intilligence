import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <DashboardLayout
      title="Analyst Profile"
      subtitle="Account credentials, JWT session details, and model pipeline"
    >
      <div style={{ display: "grid", gap: 20, maxWidth: 720 }}>
        <div className="card">
          <h2 style={{ margin: "0 0 16px", fontSize: "1.1rem" }}>Account Details</h2>
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 10, borderBottom: "1px solid var(--border-subtle)" }}>
              <span style={{ color: "var(--text-secondary)" }}>Username</span>
              <strong>{user?.username}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 10, borderBottom: "1px solid var(--border-subtle)" }}>
              <span style={{ color: "var(--text-secondary)" }}>Email</span>
              <strong>{user?.email}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 10, borderBottom: "1px solid var(--border-subtle)" }}>
              <span style={{ color: "var(--text-secondary)" }}>Role</span>
              <span className="league-tag">{user?.role || "analyst"}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Authentication</span>
              <span className="ai-badge">JWT Bearer Active</span>
            </div>
          </div>

          <div style={{ marginTop: 22 }}>
            <button type="button" className="btn btn-danger-ghost" onClick={handleLogout}>
              Sign Out of Session
            </button>
          </div>
        </div>

        <div className="card">
          <h2 style={{ margin: "0 0 10px", fontSize: "1.05rem" }}>Odds Pipeline Architecture</h2>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
            1. PostgreSQL stores normalized team ratings, past wins, and fixture schedules without static odds.
            <br />
            2. Node.js Express orchestrates JWT auth, PostgreSQL persistence, TTL-hashed odds caching, and batch Python calls.
            <br />
            3. Python FastAPI computes normalized Davidson-Logistic 3-way probabilities and decimal odds dynamically.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
