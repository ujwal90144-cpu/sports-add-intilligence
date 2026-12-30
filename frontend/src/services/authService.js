import api from "./api";

export const authService = {
  async register({ username, email, password }) {
    const response = await api.post("/auth/register", {
      username,
      email,
      password,
    });
    return response.data;
  },

  async login({ email, password }) {
    const response = await api.post("/auth/login", { email, password });
    return response.data;
  },

  async forgotPassword({ email }) {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },

  async verifyResetToken(token) {
    const response = await api.get("/auth/verify-reset-token", {
      params: { token },
    });
    return response.data;
  },

  async resetPassword({ token, password, confirmPassword }) {
    const response = await api.post("/auth/reset-password", {
      token,
      password,
      confirmPassword,
    });
    return response.data;
  },

  async getCurrentUser() {
    const response = await api.get("/auth/me");
    return response.data.user;
  },
};
