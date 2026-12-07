import axios from "axios";
import { getToken, clearToken, isTokenExpired } from "../utils/token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

const forceLogout = () => {
  clearToken();
  window.dispatchEvent(new Event("auth:logout"));
};

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    if (isTokenExpired(token)) forceLogout();
    else config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthForm = /\/auth\/(login|register)/.test(err.config?.url || "");
    if (err.response?.status === 401 && !isAuthForm) forceLogout();
    return Promise.reject(err);
  }
);

export const errMsg = (e) => {
  const d = e.response?.data;
  if (d?.details?.length) return d.details.map((x) => x.message).join(". ");
  return d?.message || (e.request && !e.response ? "Cannot reach the server. Check your connection." : e.message) || "Something went wrong";
};

export default api;
