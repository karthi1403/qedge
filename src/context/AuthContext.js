import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api/axiosInstance";
import { tokenStorage } from "../api/tokenStorage";

const AuthContext = createContext(null);

// ── Provider ───────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [activeTenant, setActiveTenant] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  
  useEffect(() => {
    const storedUser = tokenStorage.getUser();
    const storedTenant = tokenStorage.getActiveTenant();
    const accessToken = tokenStorage.getAccessToken();

    if (storedUser && accessToken) {
      setUser(storedUser);
    }
    if (storedTenant) {
      setActiveTenant(storedTenant);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((data) => {
    // data = { access_token, refresh_token, user }
    tokenStorage.setTokens(data.access_token, data.refresh_token, data.user);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore — still clear tokens locally
    } finally {
      tokenStorage.clear();
      setUser(null);
      setActiveTenant(null);
    }
  }, []);

  const selectTenant = useCallback((tenantId) => {
    tokenStorage.setActiveTenant(tenantId);
    setActiveTenant(String(tenantId));
  }, []);

  
  const hasRole = useCallback(
    (...roles) => user && roles.includes(user.role),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        activeTenant,
        isLoading,
        login,
        logout,
        selectTenant,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
};