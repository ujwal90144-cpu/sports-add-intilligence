import { useState } from "react";
import { Link } from "react-router-dom";
import ErrorMessage from "./ErrorMessage";
import { IconEye } from "./Icons";

export default function LoginForm({ onSubmit, loading = false, error = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setValidationError("");

    if (!email.trim() || !password) {
      setValidationError("Please enter your email or username and password.");
      return;
    }
    onSubmit({ email: email.trim(), password });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={validationError || error} />

      <div className="form-group">
        <label className="form-label" htmlFor="login-email">
          Email or Username
        </label>
        <input
          id="login-email"
          type="text"
          className="input"
          placeholder="analyst@oddspulse.ai"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />
      </div>

      <div className="form-group" style={{ marginBottom: 10 }}>
        <label className="form-label" htmlFor="login-password">
          Password
        </label>
        <div className="password-field-wrap">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            className="input"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <IconEye visible={showPassword} />
          </button>
        </div>
      </div>

      <div className="auth-inline-row">
        <Link to="/forgot-password" className="auth-inline-link">
          Forgot Password?
        </Link>
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        style={{ width: "100%", marginTop: 8 }}
        disabled={loading}
      >
        {loading ? "Signing in..." : "Sign In to Dashboard"}
      </button>
    </form>
  );
}
