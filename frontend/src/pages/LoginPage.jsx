import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import brandLogo from "../assets/brandLogo.svg";
import LoginForm from "../components/LoginForm";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from?.pathname || "/dashboard";

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  async function handleLogin(credentials) {
    setError("");
    setLoading(true);
    try {
      await login(credentials);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid login credentials");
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

        <h1 style={{ margin: "0 0 6px", fontSize: "1.35rem" }}>Sign In</h1>
        <p style={{ margin: "0 0 22px", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
          Access live Python-computed odds, probability analytics, and your saved favorites.
        </p>

        <LoginForm onSubmit={handleLogin} loading={loading} error={error} />

        <p
          style={{
            margin: "20px 0 0",
            textAlign: "center",
            fontSize: "0.86rem",
            color: "var(--text-secondary)",
          }}
        >
          New to the platform?{" "}
          <Link to="/register" style={{ color: "var(--accent-cyan)", fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
