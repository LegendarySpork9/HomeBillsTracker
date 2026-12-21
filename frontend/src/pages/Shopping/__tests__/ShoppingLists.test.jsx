import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
  },
}));

import api from "../../../api/client";
import ShoppingLists from "../ShoppingLists";

const mockLists = [
  { id: 1, name: "Weekly shop", store_name: "ASDA", status: "draft", item_count: 5, estimated_total: "25.00" },
  { id: 2, name: "Quick run", store_name: "Tesco", status: "active", item_count: 3, estimated_total: "12.50" },
];

function renderComponent() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ShoppingLists />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("ShoppingLists", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: mockLists });
  });

  it("renders shopping list cards", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Weekly shop")).toBeInTheDocument();
    });

    expect(screen.getByText("Quick run")).toBeInTheDocument();
  });

  it("shows status filter tabs", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "all" })).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "draft" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "active" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "purchased" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "archived" })).toBeInTheDocument();
  });

  it("filters by status tab", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "draft" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "draft" }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/shopping-lists?list_status=draft");
    });
  });

  it("shows empty state when no lists", async () => {
    api.get.mockResolvedValue({ data: [] });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("No shopping lists found")).toBeInTheDocument();
    });
  });

  it("has New List button", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText("New List").length).toBeGreaterThanOrEqual(1);
    });
  });
});
