import { useContext } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { AuthContext, AuthProvider } from "../AuthContext";
import { jwtDecode } from "../jwtDecode";
import api from "../../api/client";

vi.mock("../jwtDecode", () => ({
  jwtDecode: vi.fn(),
}));

vi.mock("../../api/client", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockJwtDecode = vi.mocked(jwtDecode);
const mockApi = vi.mocked(api);

const store: Record<string, string> = {};
const storageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { store[key] = String(value); }),
  removeItem: vi.fn((key: string) => { delete store[key]; }),
};
Object.defineProperty(globalThis, "localStorage", { value: storageMock, writable: true });

function clearStore() {
  Object.keys(store).forEach((key) => delete store[key]);
  storageMock.getItem.mockClear();
  storageMock.setItem.mockClear();
  storageMock.removeItem.mockClear();
}

function TestConsumer() {
  const ctx = useContext(AuthContext);
  if (!ctx) return null;
  const { user, login, logout, loading } = ctx;

  return (
    <div>
      <span data-testid="user">{user ? user.role : "none"}</span>
      <span data-testid="loading">{loading ? "true" : "false"}</span>
      <button data-testid="login" onClick={() => login("admin", "pass")}>Login</button>
      <button data-testid="logout" onClick={() => logout()}>Logout</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>,
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    clearStore();
    vi.clearAllMocks();
  });

  it("provides null user when no token stored", async () => {
    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(screen.getByTestId("user").textContent).toBe("none");
  });

  it("loads user from valid stored token", async () => {
    store["access_token"] = "fake.token.here";
    mockJwtDecode.mockReturnValue({
      sub: "1",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(screen.getByTestId("user").textContent).toBe("admin");
  });

  it("clears expired token", async () => {
    store["access_token"] = "fake.token.here";
    store["refresh_token"] = "fake.refresh.here";
    mockJwtDecode.mockReturnValue({
      sub: "1",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) - 3600,
    });

    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(screen.getByTestId("user").textContent).toBe("none");
    expect(storageMock.removeItem).toHaveBeenCalledWith("access_token");
    expect(storageMock.removeItem).toHaveBeenCalledWith("refresh_token");
  });

  it("login stores tokens and loads user", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: { access_token: "new.access.token", refresh_token: "new.refresh.token" },
    } as never);
    mockJwtDecode.mockReturnValue({
      sub: "1",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    fireEvent.click(screen.getByTestId("login"));

    await waitFor(() => {
      expect(screen.getByTestId("user").textContent).toBe("admin");
    });

    expect(mockApi.post).toHaveBeenCalledWith("/auth/login", { username: "admin", password: "pass" });
    expect(storageMock.setItem).toHaveBeenCalledWith("access_token", "new.access.token");
    expect(storageMock.setItem).toHaveBeenCalledWith("refresh_token", "new.refresh.token");
  });

  it("logout clears tokens and user", async () => {
    store["access_token"] = "fake.token.here";
    store["refresh_token"] = "fake.refresh.here";
    mockJwtDecode.mockReturnValue({
      sub: "1",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    mockApi.post.mockResolvedValueOnce({} as never);

    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByTestId("user").textContent).toBe("admin");
    });

    fireEvent.click(screen.getByTestId("logout"));

    await waitFor(() => {
      expect(screen.getByTestId("user").textContent).toBe("none");
    });

    expect(storageMock.removeItem).toHaveBeenCalledWith("access_token");
    expect(storageMock.removeItem).toHaveBeenCalledWith("refresh_token");
  });
});
