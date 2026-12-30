import { useState } from "react";
import { Link } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import ErrorMessage from "../components/ErrorMessage";
import { authService } from "../services/authService";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid registered email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await authService.forgotPassword({ email: trimmed });
      setResult(response);
    } catch (err) {
      setError(err.message || "Unable to process password reset request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ marginBottom: 22 }}>
          <BrandLogo size={44} subtitle="Account Recovery" />
        </div>

        <h1 style={{ margin: "0 0 6px", fontSize: "1.35rem" }}>Forgot Password</h1>
        <p style={{ margin: "0 0 22px", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
          Enter your email address and we will generate a time-limited link to reset your password.
        </p>

        <ErrorMessage message={error} />

        {result && (
          <div className="success-banner" role="status">
            <strong style={{ display: "block", marginBottom: 4 }}>
              Reset Link Sent
            </strong>
            <span>{result.message}</span>

            {result.reset_path && (
              <div className="demo-reset-box">
                <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)", marginBottom: 8 }}>
                  Direct Reset Link (Valid for {result.expires_in_minutes || 15} minutes):
                </div>
                <Link
                  to={result.reset_path}
                  className="btn btn-secondary btn-sm"
                  style={{ width: "100%" }}
                >
                  Open Reset Password Page
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="forgot-email">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              className="input"
              placeholder="analyst@oddspulse.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              disabled={loading}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 4 }}
            disabled={loading}
          >
            {loading ? "Sending Reset Link..." : "Send Reset Link"}
          </button>
        </form>

        <p
          style={{
            margin: "20px 0 0",
            textAlign: "center",
            fontSize: "0.86rem",
            color: "var(--text-secondary)",
          }}
        >
          Remembered your password?{" "}
          <Link to="/login" style={{ color: "var(--accent-cyan)", fontWeight: 600 }}>
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
