import { useCallback, useEffect, useRef, useState } from "react";
import { useFilters } from "../context/FilterContext";
import { favoriteService } from "../services/favoriteService";
import { matchService } from "../services/matchService";

export function useMatches({ useGlobalFilters = true } = {}) {
  const globalFilters = useFilters();
  const [localFilters, setLocalFilters] = useState({ sport: "All", search: "" });

  const activeFilters = useGlobalFilters
    ? { sport: globalFilters.sport, search: globalFilters.search }
    : localFilters;

  const setActiveFilters = useGlobalFilters
    ? (updater) => {
        const next =
          typeof updater === "function" ? updater(activeFilters) : updater;
        if (next.sport !== undefined) globalFilters.setSport(next.sport);
        if (next.search !== undefined) globalFilters.setSearch(next.search);
      }
    : setLocalFilters;

  const [debouncedSearch, setDebouncedSearch] = useState(activeFilters.search);
  const [matches, setMatches] = useState([]);
  const [meta, setMeta] = useState({ total: 0, cache_hits: 0, model_calls: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshingId, setRefreshingId] = useState(null);
  const [error, setError] = useState("");
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(activeFilters.search);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeFilters.search]);

  const fetchMatches = useCallback(
    async ({ forceRefresh = false } = {}) => {
      const requestId = ++requestSeqRef.current;
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (activeFilters.sport && activeFilters.sport !== "All") {
          params.sport = activeFilters.sport;
        }
        if (debouncedSearch?.trim()) {
          params.search = debouncedSearch.trim();
        }
        if (forceRefresh) {
          params.refresh = "true";
        }
        const data = await matchService.getMatches(params);
        if (requestId !== requestSeqRef.current) return;

        const list = Array.isArray(data) ? data : data.matches || [];
        setMatches(list);
        setMeta({
          total: data.total ?? list.length,
          cache_hits: data.cache_hits ?? 0,
          model_calls: data.model_calls ?? 0,
        });
      } catch (err) {
        if (requestId !== requestSeqRef.current) return;
        setError(err.message || "Failed to load matches and AI odds");
      } finally {
        if (requestId === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [activeFilters.sport, debouncedSearch]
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
      window.dispatchEvent(new Event("favorites:updated"));
    } catch (err) {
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
    filters: activeFilters,
    setFilters: setActiveFilters,
    loading,
    refreshingId,
    error,
    fetchMatches,
    toggleFavorite,
    refreshSingleMatch,
  };
}
