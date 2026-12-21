import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import ProtectedRoute from "../ProtectedRoute";
import type { AuthContextType, User } from "../../types/contexts";

function renderWithAuth(user: User | null, loading = false) {
  return render(
    <AuthContext.Provider value={{ user, loading, login: vi.fn(), logout: vi.fn() } as AuthContextType}>
      <MemoryRouter>
        <ProtectedRoute>
          <div data-testid="protected-content">Secret</div>
        </ProtectedRoute>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("ProtectedRoute", () => {
  it("shows loading while auth is loading", () => {
    renderWithAuth(null, true);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("redirects when unauthenticated", () => {
    renderWithAuth(null);
    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
  });

  it("renders children when authenticated", () => {
    renderWithAuth({ id: 1, role: "admin" });
    expect(screen.getByTestId("protected-content")).toBeInTheDocument();
  });

  it("blocks non-admin from admin routes", () => {
    render(
      <AuthContext.Provider
        value={{ user: { id: 1, role: "resident" }, loading: false, login: vi.fn(), logout: vi.fn() } as AuthContextType}
      >
        <MemoryRouter>
          <ProtectedRoute requiredRole="admin">
            <div data-testid="admin-content">Admin only</div>
          </ProtectedRoute>
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(screen.queryByTestId("admin-content")).not.toBeInTheDocument();
  });
});
