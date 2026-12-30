import DashboardLayout from "../components/DashboardLayout";
import ErrorMessage from "../components/ErrorMessage";
import FavoritesList from "../components/FavoritesList";
import LoadingSpinner from "../components/LoadingSpinner";
import { useFavorites } from "../hooks/useFavorites";

export default function FavoritesPage() {
  const { favorites, loading, error, fetchFavorites, removeFavorite } =
    useFavorites();

  return (
    <DashboardLayout
      title="Favorite Matches"
      subtitle="Personal watchlist enriched with live AI-generated odds"
      favoritesCount={favorites.length}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 18,
          gap: 12,
        }}
      >
        <span style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>
          {favorites.length} saved match(es) associated with your account
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={fetchFavorites}
          disabled={loading}
        >
          Refresh Odds
        </button>
      </div>

      <ErrorMessage message={error} onRetry={fetchFavorites} />

      {loading ? (
        <LoadingSpinner label="Loading saved matches and live AI odds..." />
      ) : (
        <FavoritesList favorites={favorites} onRemoveFavorite={removeFavorite} />
      )}
    </DashboardLayout>
  );
}
