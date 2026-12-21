import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";

import { jwtDecode } from "./jwtDecode";
import api from "../api/client";
import type { AuthContextType, User } from "../types/contexts";
import type { TokenResponse } from "../types/api";

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(() => {
    const token = localStorage.getItem("access_token");

    if (token) {
      try {
        const payload = jwtDecode(token);

        if (payload.exp * 1000 > Date.now()) {
          setUser({ id: parseInt(payload.sub), role: payload.role });
        }

        else {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          setUser(null);
        }
      }

      catch {
        setUser(null);
      }
    }

    else {
      setUser(null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (username: string, password: string): Promise<TokenResponse> => {
    const { data } = await api.post<TokenResponse>("/auth/login", { username, password });
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("refresh_token", data.refresh_token);
    loadUser();

    return data;
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem("refresh_token");

    if (refreshToken) {
      try {
        await api.post("/auth/logout", { refresh_token: refreshToken });
      }

      catch {

      }
    }

    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
