import axios from "axios";

// Only a non-secret public URL lives in the frontend. Set VITE_API_URL in frontend/.env if the API is elsewhere.
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const USER_KEY = "freshroute-user-id";

// Shopping lists are tied to an anonymous id generated once per browser (there is no login in this app).
export const getUserId = () => {
  try {
    let id = localStorage.getItem(USER_KEY);
    if (!id) {
      id = `user-${(crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24)}`;
      localStorage.setItem(USER_KEY, id);
    }
    return id;
  } catch {
    return "demo-user";
  }
};

const api = axios.create({
  baseURL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  config.headers["x-user-id"] = getUserId();
  return config;
});

// Turn any axios failure into a short, honest message for the UI.
export const errorMessage = (err, fallback = "Something went wrong.") => {
  if (err?.code === "ERR_CANCELED") return "";
  if (err?.response) {
    const data = err.response.data || {};
    if (err.response.status === 503) {
      return `${data.message || "The database is unavailable."}${data.hint ? " " + data.hint : ""}`;
    }
    return data.message || `${fallback} (HTTP ${err.response.status})`;
  }
  if (err?.code === "ECONNABORTED") return "The server took too long to respond.";
  return `Cannot reach the FreshRoute API at ${baseURL}. Is the backend running?`;
};

export const API_BASE_URL = baseURL;
export default api;
