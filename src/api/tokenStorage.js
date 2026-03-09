// src/api/tokenStorage.js

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem("access_token"),
  getRefreshToken: () => localStorage.getItem("refresh_token"),
  getUser: () => {
    const u = localStorage.getItem("user");
    return u ? JSON.parse(u) : null;
  },
  getActiveTenant: () => localStorage.getItem("activeTenant"),

  setTokens: (accessToken, refreshToken, user) => {
    localStorage.setItem("access_token", accessToken);
    if (refreshToken) localStorage.setItem("refresh_token", refreshToken);
    localStorage.setItem("user", JSON.stringify(user));
  },

  setActiveTenant: (tenantId) => {
    localStorage.setItem("activeTenant", String(tenantId));
  },

  clear: () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    localStorage.removeItem("activeTenant");
  },
};