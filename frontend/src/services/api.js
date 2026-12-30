import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const TOKEN_STORAGE_KEY = "sports_odds_jwt";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error.config?.url || "";
    const isAuthAttempt =
      reqUrl.includes("/auth/login") ||
      reqUrl.includes("/auth/register") ||
      reqUrl.includes("/auth/forgot-password") ||
      reqUrl.includes("/auth/reset-password");

    if (error.response?.status === 401 && !isAuthAttempt && getStoredToken()) {
      setStoredToken(null);
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }

    if (!error.response) {
      const isRemotePage =
        typeof window !== "undefined" &&
        !["localhost", "127.0.0.1"].includes(window.location.hostname);
      const pointsToLocal = /localhost|127\.0\.0\.1/.test(API_BASE_URL);
      const networkMsg =
        isRemotePage && pointsToLocal
          ? `Backend API is unreachable from this deployed site (currently targeting ${API_BASE_URL}). Set VITE_API_BASE_URL to your hosted backend URL ending in /api and redeploy, or test locally at http://localhost:5173.`
          : `Unable to reach backend API at ${API_BASE_URL}. Confirm the Node.js server is running.`;
      const normalized = new Error(networkMsg);
      normalized.code = "NETWORK_ERROR";
      return Promise.reject(normalized);
    }

    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      "Request failed";
    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.code = error.response?.data?.code;
    return Promise.reject(normalized);
  }
);

export default api;
