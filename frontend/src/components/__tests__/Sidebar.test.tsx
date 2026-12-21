import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import Sidebar from "../Sidebar";
import type { AuthContextType, User } from "../../types/contexts";

function renderSidebar(user: User, open = true) {
  return render(
    <AuthContext.Provider value={{ user, loading: false, login: vi.fn(), logout: vi.fn() } as AuthContextType}>
      <MemoryRouter>
        <Sidebar open={open} onClose={vi.fn()} />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("Sidebar", () => {
  it("renders nav links", () => {
    renderSidebar({ id: 1, role: "resident" });
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("shows admin links for admin role", () => {
    renderSidebar({ id: 1, role: "admin" });
    expect(screen.getByText("Users")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("hides admin links for resident role", () => {
    renderSidebar({ id: 1, role: "resident" });
    expect(screen.queryByText("Users")).not.toBeInTheDocument();
    expect(screen.queryByText("Settings")).not.toBeInTheDocument();
  });

  it("renders log out button", () => {
    renderSidebar({ id: 1, role: "admin" });
    expect(screen.getByText("Log out")).toBeInTheDocument();
  });

  it("collapses when open is false", () => {
    renderSidebar({ id: 1, role: "admin" }, false);
    const sidebar = screen.getByTestId("sidebar");
    expect(sidebar.className).toContain("-translate-x-full");
    expect(screen.queryByTestId("sidebar-overlay")).not.toBeInTheDocument();
  });

  it("shows overlay when open on mobile", () => {
    renderSidebar({ id: 1, role: "admin" }, true);
    expect(screen.getByTestId("sidebar-overlay")).toBeInTheDocument();
    const sidebar = screen.getByTestId("sidebar");
    expect(sidebar.className).toContain("translate-x-0");
  });
});
