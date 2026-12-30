import api from "./api";

export const matchService = {
  async getMatches(params = {}) {
    const response = await api.get("/matches", { params });
    return response.data;
  },

  async getMatchById(id) {
    const response = await api.get(`/matches/${id}`);
    return response.data;
  },

  async createMatch(payload) {
    const response = await api.post("/matches", payload);
    return response.data;
  },

  async refreshMatchOdds(id) {
    const response = await api.post(`/matches/${id}/refresh-odds`);
    return response.data;
  },

  async getDashboardOverview() {
    const response = await api.get("/dashboard/overview");
    return response.data.overview;
  },
};
