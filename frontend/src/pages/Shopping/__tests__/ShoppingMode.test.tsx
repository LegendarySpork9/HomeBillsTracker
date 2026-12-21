import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock("../../../utils/offlineStorage", () => ({
  cacheListData: vi.fn().mockResolvedValue(undefined),
  getCachedList: vi.fn().mockResolvedValue(null),
  queueCheckChange: vi.fn().mockResolvedValue(undefined),
  flushQueue: vi.fn().mockResolvedValue(undefined),
}));

import api from "../../../api/client";
import ShoppingMode from "../ShoppingMode";

const mockApi = vi.mocked(api);

const mockList = {
  id: 1,
  name: "Weekly shop",
  store_id: 1,
  store_name: "ASDA",
  status: "active",
  list_organisation: "ungrouped",
  items: [
    { id: 1, product_id: 1, product_name: "Milk 2L", category_name: "Dairy", quantity: 1, estimated_price: "1.50", checked_off: false },
    { id: 2, product_id: 2, product_name: "Butter", category_name: "Dairy", quantity: 1, estimated_price: "2.00", checked_off: true },
  ],
};

function renderComponent() {
  return render(
    <MemoryRouter initialEntries={["/shopping/1/shop"]}>
      <ToastProvider>
        <Routes>
          <Route path="/shopping/:id/shop" element={<ShoppingMode />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("ShoppingMode", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockResolvedValue({ data: mockList } as never);

    if (!navigator.wakeLock) {
      Object.defineProperty(navigator, "wakeLock", {
        value: { request: vi.fn().mockResolvedValue({ release: vi.fn() }) },
        writable: true,
        configurable: true,
      });
    }
  });

  it("renders items in full-screen mode", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    expect(screen.getByText("Butter")).toBeInTheDocument();
    expect(screen.getByText("Weekly shop")).toBeInTheDocument();
  });

  it("shows remaining and done totals", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    expect(screen.getAllByText("1.50").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("2.00").length).toBeGreaterThanOrEqual(1);
  });

  it("shows exit button", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/Exit/)).toBeInTheDocument();
    });
  });

  it("shows done section with count", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    expect(screen.getAllByText(/Done \(1\)/).length).toBeGreaterThanOrEqual(1);
  });

  it("checks off an item on tap", async () => {
    mockApi.patch.mockResolvedValueOnce({ data: {} } as never);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    const milkButton = screen.getByText("Milk 2L").closest("button");
    fireEvent.click(milkButton!);

    await waitFor(() => {
      expect(mockApi.patch).toHaveBeenCalledWith("/shopping-lists/1/items/1", { checked_off: true });
    });
  });

  it("falls back to cached data when API fails", async () => {
    const { getCachedList } = await import("../../../utils/offlineStorage");
    const mockGetCachedList = vi.mocked(getCachedList);
    mockApi.get.mockRejectedValueOnce(new Error("Network error"));
    mockGetCachedList.mockResolvedValueOnce(mockList as never);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    expect(mockGetCachedList).toHaveBeenCalledWith("1");
  });

  it("shows remaining and done item counts", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    expect(screen.getByText(/Remaining \(1\)/)).toBeInTheDocument();
  });

  it("shows list name in header", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Weekly shop")).toBeInTheDocument();
    });
  });
});
