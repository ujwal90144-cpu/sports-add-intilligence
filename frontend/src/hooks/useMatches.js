import { useCallback, useEffect, useState } from "react";
import { matchService } from "../services/matchService";
import { favoriteService } from "../services/favoriteService";

export function useMatches(initialFilters = {}) {
  const [matches, setMatches] = useState([]);
  const [meta, setMeta] = useState({ total: 0, cache_hits: 0, model_calls: 0 });
  const [filters, setFilters] = useState({
    sport: "All",
    search: "",
    ...initialFilters,
  });
  const [loading, setLoading] = useState(true);
  const [refreshingId, setRefreshingId] = useState(null);
  const [error, setError] = useState("");

  const fetchMatches = useCallback(
    async ({ forceRefresh = false } = {}) => {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (filters.sport && filters.sport !== "All") {
          params.sport = filters.sport;
        }
        if (filters.search?.trim()) {
          params.search = filters.search.trim();
        }
        if (forceRefresh) {
          params.refresh = "true";
        }
        const data = await matchService.getMatches(params);
        const list = Array.isArray(data) ? data : data.matches || [];
        setMatches(list);
        setMeta({
          total: data.total ?? list.length,
          cache_hits: data.cache_hits ?? 0,
          model_calls: data.model_calls ?? 0,
        });
      } catch (err) {
        setError(err.message || "Failed to load matches and AI odds");
      } finally {
        setLoading(false);
      }
    },
    [filters.sport, filters.search]
  );

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const toggleFavorite = useCallback(async (match) => {
    const currentlyFav = Boolean(match.is_favorite);
    setMatches((prev) =>
      prev.map((m) =>
        m.match_id === match.match_id ? { ...m, is_favorite: !currentlyFav } : m
      )
    );

    try {
      if (currentlyFav) {
        await favoriteService.removeFavorite(match.match_id);
      } else {
        await favoriteService.addFavorite(match.match_id);
      }
    } catch (err) {
      // Revert optimistic toggle if API call fails
      setMatches((prev) =>
        prev.map((m) =>
          m.match_id === match.match_id ? { ...m, is_favorite: currentlyFav } : m
        )
      );
      setError(err.message || "Unable to update favorite status");
    }
  }, []);

  const refreshSingleMatch = useCallback(async (matchId) => {
    setRefreshingId(matchId);
    setError("");
    try {
      const data = await matchService.refreshMatchOdds(matchId);
      const updated = data.match || data;
      setMatches((prev) =>
        prev.map((m) => (m.match_id === matchId ? updated : m))
      );
    } catch (err) {
      setError(err.message || "Failed to recalculate AI odds");
    } finally {
      setRefreshingId(null);
    }
  }, []);

  return {
    matches,
    meta,
    filters,
    setFilters,
    loading,
    refreshingId,
    error,
    fetchMatches,
    toggleFavorite,
    refreshSingleMatch,
  };
}
