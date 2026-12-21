import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WizardLayout from "./pages/Wizard/WizardLayout";
import AdminLayout from "./pages/Admin/AdminLayout";
import Users from "./pages/Admin/Users";
import Stores from "./pages/Admin/Stores";
import Categories from "./pages/Admin/Categories";
import Settings from "./pages/Admin/Settings";
import Logs from "./pages/Admin/Logs";
import ShoppingLists from "./pages/Shopping/ShoppingLists";
import NewList from "./pages/Shopping/NewList";
import ListDetail from "./pages/Shopping/ListDetail";
import ShoppingMode from "./pages/Shopping/ShoppingMode";
import Products from "./pages/Products/Products";
import api from "./api/client";
import type { WizardStatusResponse } from "./types/api";

function SetupGuard({ children }: { children: ReactNode }) {
  const [setupComplete, setSetupComplete] = useState<boolean | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    api.get<WizardStatusResponse>("/wizard/status")
      .then((res) => setSetupComplete(res.data.complete))
      .catch(() => setSetupComplete(true));
  }, []);

  useEffect(() => {

    if (setupComplete === false && location.pathname !== "/setup") {
      navigate("/setup", { replace: true });
    }

  }, [setupComplete, location.pathname, navigate]);

  if (setupComplete === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-500 dark:text-gray-400">Loading...</p>
      </div>
    );
  }

  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <SetupGuard>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/setup" element={<WizardLayout />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />

              <Route path="/shopping" element={<ShoppingLists />} />
              <Route path="/shopping/new" element={<NewList />} />
              <Route path="/shopping/:id" element={<ListDetail />} />
              <Route path="/shopping/:id/shop" element={<ShoppingMode />} />
              <Route path="/products" element={<Products />} />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="users" replace />} />
                <Route path="users" element={<Users />} />
                <Route path="stores" element={<Stores />} />
                <Route path="categories" element={<Categories />} />
                <Route path="settings" element={<Settings />} />
                <Route path="logs" element={<Logs />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
            </SetupGuard>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
