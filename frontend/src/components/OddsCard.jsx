export default function OddsCard({
  teamA,
  teamB,
  odds,
  probabilities,
  compact = false,
}) {
  const pA = Number(probabilities?.teamA || 0);
  const pB = Number(probabilities?.teamB || 0);
  const pD = Number(probabilities?.draw || 0);

  const favorite = pA >= pB ? "teamA" : "teamB";

  return (
    <div className="odds-grid tabular-nums">
      <div className={`odds-box ${favorite === "teamA" ? "highlight" : ""}`}>
        <span className="odds-outcome" title={teamA}>
          {compact ? "Home / A" : teamA}
        </span>
        <span className="odds-value">{Number(odds?.teamA || 0).toFixed(2)}</span>
        <span className="odds-prob">{(pA * 100).toFixed(1)}%</span>
      </div>

      <div className="odds-box">
        <span className="odds-outcome">Draw</span>
        <span className="odds-value">{Number(odds?.draw || 0).toFixed(2)}</span>
        <span className="odds-prob">{(pD * 100).toFixed(1)}%</span>
      </div>

      <div className={`odds-box ${favorite === "teamB" ? "highlight" : ""}`}>
        <span className="odds-outcome" title={teamB}>
          {compact ? "Away / B" : teamB}
        </span>
        <span className="odds-value">{Number(odds?.teamB || 0).toFixed(2)}</span>
        <span className="odds-prob">{(pB * 100).toFixed(1)}%</span>
      </div>
    </div>
  );
}
