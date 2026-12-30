import api from "./api";

export const agentService = {
  async query(question) {
    const response = await api.post("/agent/query", { query: question });
    return response.data;
  },

  async getHistory() {
    const response = await api.get("/agent/history");
    return response.data.history || [];
  },
};
