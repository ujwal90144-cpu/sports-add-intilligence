import { useState } from "react";
import ErrorMessage from "./ErrorMessage";

export default function LoginForm({ onSubmit, loading = false, error = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

      <div className="form-group">
        <label className="form-label" htmlFor="login-password">
          Password
        </label>
        <input
          id="login-password"
          type="password"
          className="input"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        style={{ width: "100%", marginTop: 6 }}
        disabled={loading}
      >
        {loading ? "Signing in..." : "Sign In to Dashboard"}
      </button>
    </form>
  );
}
