import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import ErrorMessage from "../components/ErrorMessage";
import { IconEye } from "../components/Icons";
import LoadingSpinner from "../components/LoadingSpinner";
import { authService } from "../services/authService";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenEmail, setTokenEmail] = useState("");
  const [tokenError, setTokenError] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function validateToken() {
      if (!token) {
        setTokenError("Missing password reset token. Please request a new reset link.");
        setTokenValid(false);
        setVerifying(false);
        return;
      }

      setVerifying(true);
      setTokenError("");
      try {
        const res = await authService.verifyResetToken(token);
        if (!cancelled) {
          setTokenValid(Boolean(res.valid));
          setTokenEmail(res.email || "");
        }
      } catch (err) {
        if (!cancelled) {
          setTokenValid(false);
          setTokenError(
            err.message || "This password reset link is invalid or has expired."
          );
        }
      } finally {
        if (!cancelled) {
          setVerifying(false);
        }
      }
    }

    validateToken();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    if (password.length < 6) {
      setFormError("New password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authService.resetPassword({
        token,
        password,
        confirmPassword,
      });
      setSuccessMessage(
        response.message || "Password updated successfully. You can now sign in."
      );
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setFormError(err.message || "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ marginBottom: 22 }}>
          <BrandLogo size={44} subtitle="Security & Password Reset" />
        </div>

        <h1 style={{ margin: "0 0 6px", fontSize: "1.35rem" }}>Reset Password</h1>

        {verifying ? (
          <LoadingSpinner label="Validating time-limited reset token..." />
        ) : !tokenValid ? (
          <div>
            <ErrorMessage message={tokenError} />
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
              <Link to="/forgot-password" className="btn btn-primary" style={{ width: "100%" }}>
                Request New Reset Link
              </Link>
              <Link to="/login" className="btn btn-ghost" style={{ width: "100%" }}>
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : successMessage ? (
          <div>
            <div className="success-banner" role="status">
              <strong style={{ display: "block", marginBottom: 4 }}>
                Password Reset Complete
              </strong>
              <span>{successMessage}</span>
            </div>
            <Link to="/login" className="btn btn-primary" style={{ width: "100%" }}>
              Sign In with New Password
            </Link>
          </div>
        ) : (
          <>
            <p style={{ margin: "0 0 20px", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
              Create a new password{tokenEmail ? ` for ${tokenEmail}` : ""}.
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <ErrorMessage message={formError} />

              <div className="form-group">
                <label className="form-label" htmlFor="reset-new-password">
                  New Password
                </label>
                <div className="password-field-wrap">
                  <input
                    id="reset-new-password"
                    type={showPassword ? "text" : "password"}
                    className="input"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    disabled={submitting}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide new password" : "Show new password"}
                  >
                    <IconEye visible={showPassword} />
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reset-confirm-password">
                  Confirm Password
                </label>
                <div className="password-field-wrap">
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    className="input"
                    placeholder="Repeat your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    disabled={submitting}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  >
                    <IconEye visible={showConfirm} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: 6 }}
                disabled={submitting}
              >
                {submitting ? "Updating Password..." : "Submit New Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
