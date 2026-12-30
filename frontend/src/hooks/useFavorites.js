import { useCallback, useEffect, useState } from "react";
import { favoriteService } from "../services/favoriteService";

export function useFavorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchFavorites = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await favoriteService.getFavorites();
      setFavorites(data.favorites || []);
    } catch (err) {
      setError(err.message || "Failed to load favorite matches");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const removeFavorite = useCallback(async (matchId) => {
    setError("");
    try {
      await favoriteService.removeFavorite(matchId);
      setFavorites((prev) => prev.filter((item) => item.match_id !== matchId));
      window.dispatchEvent(new Event("favorites:updated"));
    } catch (err) {
      setError(err.message || "Failed to remove favorite match");
    }
  }, []);

  return {
    favorites,
    loading,
    error,
    fetchFavorites,
    removeFavorite,
  };
}
