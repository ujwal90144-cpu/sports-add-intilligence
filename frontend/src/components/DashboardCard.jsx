export default function DashboardCard({
  label,
  value,
  meta,
  icon,
  tone = "blue",
}) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {icon && <span className={`stat-icon stat-icon-${tone}`}>{icon}</span>}
      </div>
      <div className="stat-value tabular-nums">{value}</div>
      {meta && <div className={`stat-meta stat-meta-${tone}`}>{meta}</div>}
    </article>
  );
}
