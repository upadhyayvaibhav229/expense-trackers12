const KEY = "ledgerly_token";

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => localStorage.setItem(KEY, t);
export const clearToken = () => localStorage.removeItem(KEY);

// Reads the "exp" claim so the UI can log out before the API rejects the token.
export function isTokenExpired(token) {
  try {
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(b64));
    return !exp || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
