import MatchCard from "./MatchCard";

export default function FavoritesList({ favorites, onRemoveFavorite }) {
  if (!favorites || favorites.length === 0) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
        <h3 style={{ margin: "0 0 8px", fontSize: "1.05rem" }}>
          No Saved Favorites Yet
        </h3>
        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          Star any match on the Matches or AI Predictions page to track its Python-generated odds and win probabilities here.
        </p>
      </div>
    );
  }

  return (
    <div className="matches-grid">
      {favorites.map((match) => (
        <MatchCard
          key={match.match_id}
          match={{ ...match, is_favorite: true }}
          onToggleFavorite={() => onRemoveFavorite(match.match_id)}
          showRemoveButton
        />
      ))}
    </div>
  );
}
