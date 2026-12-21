import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

import api from "../../../api/client";
import Users from "../Users";

const mockApi = vi.mocked(api);

const mockUsers = [
  { id: 1, username: "admin", role: "admin", is_active: true },
  { id: 2, username: "resident1", role: "resident", is_active: true },
  { id: 3, username: "inactive", role: "resident", is_active: false },
];

function renderUsers() {
  return render(
    <ToastProvider>
      <Users />
    </ToastProvider>,
  );
}

describe("Users", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockResolvedValue({ data: mockUsers } as never);
  });

  it("renders user table after loading", async () => {
    renderUsers();

    await waitFor(() => {
      expect(screen.getByText("resident1")).toBeInTheDocument();
    });

    expect(screen.getByText("inactive")).toBeInTheDocument();
    expect(screen.getAllByText("admin").length).toBe(2);
  });

  it("shows role badges", async () => {
    renderUsers();

    await waitFor(() => {
      expect(screen.getAllByText("resident").length).toBe(2);
    });
  });

  it("shows active and inactive status", async () => {
    renderUsers();

    await waitFor(() => {
      expect(screen.getAllByText("Active").length).toBe(2);
    });

    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("shows add user form when button clicked", async () => {
    renderUsers();

    await waitFor(() => {
      expect(screen.getByText("Add User")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Add User"));
    expect(screen.getByPlaceholderText("Username")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Password")).toBeInTheDocument();
    expect(screen.getByText("Create User")).toBeInTheDocument();
  });

  it("toggles form button text", async () => {
    renderUsers();

    await waitFor(() => {
      expect(screen.getByText("Add User")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Add User"));
    expect(screen.getByText("Cancel")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByText("Add User")).toBeInTheDocument();
  });

  it("creates user successfully", async () => {
    mockApi.post.mockResolvedValueOnce({ data: { id: 4, username: "newuser", role: "resident", is_active: true } } as never);
    renderUsers();

    await waitFor(() => {
      expect(screen.getByText("Add User")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Add User"));
    fireEvent.change(screen.getByPlaceholderText("Username"), { target: { value: "newuser" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "pass123" } });
    fireEvent.click(screen.getByText("Create User"));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith("/users", {
        username: "newuser",
        password: "pass123",
        role: "resident",
      });
    });
  });

  it("shows error on duplicate username", async () => {
    mockApi.post.mockRejectedValueOnce({
      response: { data: { detail: "Username already exists" } },
    });
    renderUsers();

    await waitFor(() => {
      expect(screen.getByText("Add User")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Add User"));
    fireEvent.change(screen.getByPlaceholderText("Username"), { target: { value: "admin" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "pass123" } });
    fireEvent.click(screen.getByText("Create User"));

    await waitFor(() => {
      expect(screen.getAllByText("Username already exists").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("toggles user active status", async () => {
    mockApi.patch.mockResolvedValueOnce({ data: {} } as never);
    renderUsers();

    await waitFor(() => {
      expect(screen.getAllByTitle("Deactivate").length).toBe(2);
    });

    fireEvent.click(screen.getAllByTitle("Deactivate")[0]);

    await waitFor(() => {
      expect(mockApi.patch).toHaveBeenCalledWith("/users/1", { is_active: false });
    });
  });

  it("shows activate button for inactive users", async () => {
    renderUsers();

    await waitFor(() => {
      expect(screen.getByTitle("Activate")).toBeInTheDocument();
    });
  });
});
