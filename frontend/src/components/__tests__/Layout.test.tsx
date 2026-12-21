import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import { ThemeProvider } from "../../contexts/ThemeContext";
import Layout from "../Layout";
import type { AuthContextType } from "../../types/contexts";

function renderLayout() {
  return render(
    <ThemeProvider>
      <AuthContext.Provider
        value={{ user: { id: 1, role: "admin" }, loading: false, login: vi.fn(), logout: vi.fn() } as AuthContextType}
      >
        <MemoryRouter>
          <Layout />
        </MemoryRouter>
      </AuthContext.Provider>
    </ThemeProvider>,
  );
}

describe("Layout", () => {
  it("renders sidebar", () => {
    renderLayout();
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
  });

  it("renders hamburger button", () => {
    renderLayout();
    expect(screen.getByTestId("hamburger")).toBeInTheDocument();
  });

  it("opens sidebar on hamburger click", () => {
    renderLayout();
    const sidebar = screen.getByTestId("sidebar");
    expect(sidebar.className).toContain("-translate-x-full");

    fireEvent.click(screen.getByTestId("hamburger"));
    expect(sidebar.className).toContain("translate-x-0");
  });
});
