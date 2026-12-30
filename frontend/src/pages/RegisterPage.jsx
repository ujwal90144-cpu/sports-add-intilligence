import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import brandLogo from "../assets/brandLogo.svg";
import RegisterForm from "../components/RegisterForm";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleRegister(payload) {
    setError("");
    setLoading(true);
    try {
      await register(payload);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
          <img src={brandLogo} alt="Oddspulse AI" className="brand-mark" />
          <div>
            <div className="brand-title" style={{ fontSize: "1.2rem" }}>
              Oddspulse AI
            </div>
            <div className="brand-subtitle">Sports Odds Intelligence</div>
          </div>
        </div>

        <h1 style={{ margin: "0 0 6px", fontSize: "1.35rem" }}>Create Account</h1>
        <p style={{ margin: "0 0 22px", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
          Register for full access to AI odds generation, favorites tracking, and match insights.
        </p>

        <RegisterForm onSubmit={handleRegister} loading={loading} error={error} />

        <p
          style={{
            margin: "20px 0 0",
            textAlign: "center",
            fontSize: "0.86rem",
            color: "var(--text-secondary)",
          }}
        >
          Already registered?{" "}
          <Link to="/login" style={{ color: "var(--accent-cyan)", fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
