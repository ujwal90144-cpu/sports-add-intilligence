import { useState } from "react";
import ErrorMessage from "./ErrorMessage";

export default function RegisterForm({ onSubmit, loading = false, error = "" }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [validationError, setValidationError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setValidationError("");

    if (username.trim().length < 3) {
      setValidationError("Username must be at least 3 characters.");
      return;
    }
    if (!email.includes("@")) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setValidationError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    onSubmit({
      username: username.trim(),
      email: email.trim(),
      password,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={validationError || error} />

      <div className="form-group">
        <label className="form-label" htmlFor="reg-username">
          Username
        </label>
        <input
          id="reg-username"
          type="text"
          className="input"
          placeholder="quant_analyst"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="reg-email">
          Email Address
        </label>
        <input
          id="reg-email"
          type="email"
          className="input"
          placeholder="analyst@oddspulse.ai"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="reg-password">
          Password
        </label>
        <input
          id="reg-password"
          type="password"
          className="input"
          placeholder="Minimum 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="reg-confirm">
          Confirm Password
        </label>
        <input
          id="reg-confirm"
          type="password"
          className="input"
          placeholder="Repeat your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        style={{ width: "100%", marginTop: 6 }}
        disabled={loading}
      >
        {loading ? "Creating Account..." : "Create Analyst Account"}
      </button>
    </form>
  );
}
