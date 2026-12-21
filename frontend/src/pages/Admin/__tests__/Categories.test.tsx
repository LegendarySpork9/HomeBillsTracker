import { render, screen, fireEvent, waitFor } from "@testing-library/react";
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
import Categories from "../Categories";

const mockApi = vi.mocked(api);

const mockCategories = [
  { id: 1, name: "Dairy", display_order: 1, is_preseeded: true },
  { id: 2, name: "Bakery", display_order: 2, is_preseeded: true },
  { id: 3, name: "Custom", display_order: 3, is_preseeded: false },
];

function renderCategories() {
  return render(
    <ToastProvider>
      <Categories />
    </ToastProvider>,
  );
}

describe("Categories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockResolvedValue({ data: mockCategories } as never);
  });

  it("renders category table after loading", async () => {
    renderCategories();

    await waitFor(() => {
      expect(screen.getByText("Dairy")).toBeInTheDocument();
    });

    expect(screen.getByText("Bakery")).toBeInTheDocument();
    expect(screen.getByText("Custom")).toBeInTheDocument();
  });

  it("creates a new category", async () => {
    mockApi.post.mockResolvedValueOnce({ data: { id: 4, name: "Frozen", display_order: 4, is_preseeded: false } } as never);
    renderCategories();

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Category name")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("Category name"), { target: { value: "Frozen" } });
    fireEvent.click(screen.getByText("Add Category"));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith("/categories", { name: "Frozen" });
    });
  });

  it("shows confirmation modal on delete click", async () => {
    renderCategories();

    await waitFor(() => {
      expect(screen.getAllByTitle("Delete").length).toBe(1);
    });

    fireEvent.click(screen.getAllByTitle("Delete")[0]);
    expect(screen.getByTestId("delete-modal")).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument();
  });

  it("deletes a category after confirmation", async () => {
    mockApi.delete.mockResolvedValueOnce({} as never);
    renderCategories();

    await waitFor(() => {
      expect(screen.getAllByTitle("Delete").length).toBe(1);
    });

    fireEvent.click(screen.getAllByTitle("Delete")[0]);
    fireEvent.click(screen.getByText("Delete", { selector: "button.bg-red-600" }));

    await waitFor(() => {
      expect(mockApi.delete).toHaveBeenCalledWith("/categories/3");
    });
  });

  it("enters edit mode", async () => {
    renderCategories();

    await waitFor(() => {
      expect(screen.getAllByTitle("Edit").length).toBe(1);
    });

    fireEvent.click(screen.getAllByTitle("Edit")[0]);
    expect(screen.getByTitle("Save")).toBeInTheDocument();
    expect(screen.getByTitle("Cancel")).toBeInTheDocument();
  });
});
