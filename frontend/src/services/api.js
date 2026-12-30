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
  timeout: 15000,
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
      reqUrl.includes("/auth/login") || reqUrl.includes("/auth/register");

    if (error.response?.status === 401 && !isAuthAttempt && getStoredToken()) {
      setStoredToken(null);
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    let message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      "Request failed";

    if (!error.response) {
      message = `Cannot reach API server at ${API_BASE_URL}. Ensure the backend is running or VITE_API_BASE_URL is configured.`;
    }

    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.code = error.response?.data?.code;
    return Promise.reject(normalized);
  }
);

export default api;
