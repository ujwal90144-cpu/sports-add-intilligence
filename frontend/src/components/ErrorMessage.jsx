export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div>
        <strong style={{ display: "block", fontSize: "0.85rem", marginBottom: 2 }}>
          Service Error
        </strong>
        <span style={{ fontSize: "0.88rem" }}>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
