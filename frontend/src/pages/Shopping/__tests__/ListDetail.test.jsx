import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from "../../../api/client";
import ListDetail from "../ListDetail";

const mockList = {
  id: 1,
  name: "Weekly shop",
  store_id: 1,
  store_name: "ASDA",
  status: "draft",
  list_organisation: "ungrouped",
  created_by: 1,
  created_by_username: "admin",
  last_modified_by: 1,
  estimated_total: "3.50",
  items: [
    { id: 1, product_id: 1, product_name: "Milk 2L", category_name: "Dairy", category_id: 1, quantity: 1, estimated_price: "1.50", checked_off: false, display_order: 0 },
    { id: 2, product_id: 2, product_name: "Butter", category_name: "Dairy", category_id: 1, quantity: 1, estimated_price: "2.00", checked_off: false, display_order: 1 },
  ],
};

function renderComponent() {
  return render(
    <MemoryRouter initialEntries={["/shopping/1"]}>
      <ToastProvider>
        <Routes>
          <Route path="/shopping/:id" element={<ListDetail />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("ListDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: mockList });
  });

  it("renders list name and items", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Weekly shop")).toBeInTheDocument();
    });

    expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    expect(screen.getByText("Butter")).toBeInTheDocument();
  });

  it("shows estimated total", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("3.50")).toBeInTheDocument();
    });
  });

  it("shows activate and delete buttons for draft", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Activate")).toBeInTheDocument();
    });

    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("transitions list to active", async () => {
    api.post.mockResolvedValueOnce({ data: { ...mockList, status: "active" } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Activate")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Activate"));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/shopping-lists/1/activate");
    });
  });

  it("deletes a draft list", async () => {
    api.delete.mockResolvedValueOnce({});
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Delete")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Delete"));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/shopping-lists/1");
    });
  });

  it("removes an item", async () => {
    api.delete.mockResolvedValueOnce({});
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByText("\u00d7");
    fireEvent.click(removeButtons[0]);

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/shopping-lists/1/items/1");
    });
  });

  it("changes organisation mode", async () => {
    api.patch.mockResolvedValueOnce({ data: { ...mockList, list_organisation: "manual" } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByDisplayValue("Ungrouped")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByDisplayValue("Ungrouped"), { target: { value: "manual" } });

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith("/shopping-lists/1", { list_organisation: "manual" });
    });
  });

  it("shows Start Shopping link when active", async () => {
    api.get.mockResolvedValue({ data: { ...mockList, status: "active" } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Start Shopping")).toBeInTheDocument();
    });

    expect(screen.getByText("Start Shopping").closest("a").getAttribute("href")).toBe("/shopping/1/shop");
  });

  it("hides Start Shopping link when draft", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Weekly shop")).toBeInTheDocument();
    });

    expect(screen.queryByText("Start Shopping")).not.toBeInTheDocument();
  });

  it("shows Mark as Purchased button when active", async () => {
    api.get.mockResolvedValue({ data: { ...mockList, status: "active" } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Mark as Purchased")).toBeInTheDocument();
    });
  });

  it("shows Archive button when purchased", async () => {
    api.get.mockResolvedValue({ data: { ...mockList, status: "purchased" } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Archive")).toBeInTheDocument();
    });
  });

  it("shows no action buttons when archived", async () => {
    api.get.mockResolvedValue({ data: { ...mockList, status: "archived", items: [] } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Weekly shop")).toBeInTheDocument();
    });

    expect(screen.queryByText("Activate")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete")).not.toBeInTheDocument();
    expect(screen.queryByText("Mark as Purchased")).not.toBeInTheDocument();
    expect(screen.queryByText("Archive")).not.toBeInTheDocument();
  });
});
