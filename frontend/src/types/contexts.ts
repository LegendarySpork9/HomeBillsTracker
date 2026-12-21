import type { TokenResponse } from "./api";

export interface User {
  id: number;
  role: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<TokenResponse>;
  logout: () => Promise<void>;
}

export interface ThemeContextType {
  dark: boolean;
  toggle: () => void;
}

export type ToastType = "success" | "warning" | "error" | "info";

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

export interface ToastContextType {
  addToast: (message: string, type?: ToastType, duration?: number) => number;
  removeToast: (id: number) => void;
}

export interface JwtPayload {
  sub: string;
  role: string;
  exp: number;
}
