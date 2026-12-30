export default function LoadingSpinner({ label = "Computing AI odds..." }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <div className="spinner" />
      <span style={{ fontSize: "0.88rem" }}>{label}</span>
    </div>
  );
}
