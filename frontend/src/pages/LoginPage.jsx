import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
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
        <div style={{ marginBottom: 22 }}>
          <BrandLogo size={44} subtitle="See the game through intelligence" />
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
