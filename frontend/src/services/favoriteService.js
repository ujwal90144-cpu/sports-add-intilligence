import api from "./api";

export const favoriteService = {
  async getFavorites() {
    const response = await api.get("/favorites");
    return response.data;
  },

  async addFavorite(matchId) {
    const response = await api.post("/favorites", { match_id: matchId });
    return response.data;
  },

  async removeFavorite(matchId) {
    const response = await api.delete(`/favorites/${matchId}`);
    return response.data;
  },
};
