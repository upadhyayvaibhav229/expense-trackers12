import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../services";
import { clearToken, getToken, isTokenExpired, setToken } from "../utils/token";
import { setCurrencyPreference } from "../utils/format";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on first load
  useEffect(() => {
    const token = getToken();
    if (!token || isTokenExpired(token)) {
      clearToken();
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.user);
        setCurrencyPreference(res.user.currency);
      })
      .catch(() => {
        clearToken();
        setCurrencyPreference("USD");
      })
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when a token expires or the API answers 401
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const login = useCallback(async (creds) => {
    const res = await authApi.login(creds);
    setToken(res.token);
    setUser(res.user);
    setCurrencyPreference(res.user.currency);
  }, []);

  const register = useCallback(async (data) => {
    const res = await authApi.register(data);
    setToken(res.token);
    setUser(res.user);
    setCurrencyPreference(res.user.currency);
  }, []);

  const updateProfile = useCallback(async (profile) => {
    const res = await authApi.updateProfile(profile);
    setUser(res.user);
    setCurrencyPreference(res.user.currency);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* token is dropped either way */ }
    clearToken();
    setUser(null);
    setCurrencyPreference("USD");
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, updateProfile, logout }),
    [user, loading, login, register, updateProfile, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
