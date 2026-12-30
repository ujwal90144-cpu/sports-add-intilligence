export default function ProbabilityBar({
  teamA,
  teamB,
  probabilities,
}) {
  const probA = Number(probabilities?.teamA || 0) * 100;
  const probDraw = Number(probabilities?.draw || 0) * 100;
  const probB = Number(probabilities?.teamB || 0) * 100;

  return (
    <div className="prob-bar-wrapper">
      <div className="prob-bar-track" aria-label="Outcome probability distribution">
        <div
          className="prob-seg-a"
          style={{ width: `${probA}%` }}
          title={`${teamA}: ${probA.toFixed(1)}%`}
        />
        <div
          className="prob-seg-draw"
          style={{ width: `${probDraw}%` }}
          title={`Draw: ${probDraw.toFixed(1)}%`}
        />
        <div
          className="prob-seg-b"
          style={{ width: `${probB}%` }}
          title={`${teamB}: ${probB.toFixed(1)}%`}
        />
      </div>
      <div className="prob-legend tabular-nums">
        <span style={{ color: "#60a5fa" }}>
          {teamA}: {probA.toFixed(1)}%
        </span>
        <span style={{ color: "#fbbf24" }}>
          Draw: {probDraw.toFixed(1)}%
        </span>
        <span style={{ color: "#34d399" }}>
          {teamB}: {probB.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}
