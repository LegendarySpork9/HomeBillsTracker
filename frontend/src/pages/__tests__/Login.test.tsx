import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";
import Login from "../Login";
import type { AuthContextType } from "../../types/contexts";

const mockLogin = vi.fn();

function renderLogin() {
  return render(
    <AuthContext.Provider value={{ user: null, loading: false, login: mockLogin, logout: vi.fn() } as AuthContextType}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("Login", () => {
  beforeEach(() => {
    mockLogin.mockReset();
  });

  it("renders login form", () => {
    renderLogin();
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByText("Sign in")).toBeInTheDocument();
  });

  it("submits credentials", async () => {
    mockLogin.mockResolvedValueOnce({});
    renderLogin();

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "pass123" } });
    fireEvent.click(screen.getByText("Sign in"));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith("admin", "pass123");
    });
  });

  it("shows error on failure", async () => {
    mockLogin.mockRejectedValueOnce(new Error("fail"));
    renderLogin();

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong" } });
    fireEvent.click(screen.getByText("Sign in"));

    await waitFor(() => {
      expect(screen.getByTestId("login-error")).toBeInTheDocument();
    });
  });
});
