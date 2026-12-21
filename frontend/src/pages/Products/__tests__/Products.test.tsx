import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import api from "../../../api/client";
import Products from "../Products";

const mockApi = vi.mocked(api);

const mockStores = [{ id: 1, name: "ASDA" }, { id: 2, name: "Tesco" }];
const mockCategories = [{ id: 1, name: "Dairy" }, { id: 2, name: "Bakery" }];
const mockProducts = [
  { id: 1, name: "Milk 2L", store_id: 1, category_id: 1, current_price: "1.50", is_active: true },
  { id: 2, name: "Bread", store_id: 2, category_id: 2, current_price: "1.20", is_active: true },
];

function renderComponent() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <Products />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("Products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockImplementation(((url: string) => {
      if (url === "/stores") return Promise.resolve({ data: mockStores });
      if (url === "/categories") return Promise.resolve({ data: mockCategories });
      if (url.startsWith("/products")) return Promise.resolve({ data: mockProducts });
      return Promise.resolve({ data: [] });
    }) as never);
  });

  it("renders product table", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    expect(screen.getByText("Bread")).toBeInTheDocument();
  });

  it("shows store and category filters", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("All stores")).toBeInTheDocument();
    });

    expect(screen.getByText("All categories")).toBeInTheDocument();
  });

  it("has search input", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Search products...")).toBeInTheDocument();
    });
  });

  it("adds product to favourites", async () => {
    mockApi.post.mockResolvedValueOnce({ data: {} } as never);
    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText("Favourite").length).toBe(2);
    });

    fireEvent.click(screen.getAllByText("Favourite")[0]);

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith("/favourites", { product_id: 1 });
    });
  });

  it("shows empty state when no products", async () => {
    mockApi.get.mockImplementation(((url: string) => {
      if (url === "/stores") return Promise.resolve({ data: mockStores });
      if (url === "/categories") return Promise.resolve({ data: mockCategories });
      return Promise.resolve({ data: [] });
    }) as never);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("No products found")).toBeInTheDocument();
    });
  });

  it("filters by store", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("All stores")).toBeInTheDocument();
    });

    const storeSelect = screen.getByDisplayValue("All stores");
    fireEvent.change(storeSelect, { target: { value: "1" } });

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith("/products?store_id=1");
    });
  });

  it("filters by category", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("All categories")).toBeInTheDocument();
    });

    const categorySelect = screen.getByDisplayValue("All categories");
    fireEvent.change(categorySelect, { target: { value: "1" } });

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith("/products?category_id=1");
    });
  });

  it("searches by text", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Search products...")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("Search products..."), { target: { value: "Milk" } });

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith("/products?search=Milk");
    });
  });

  it("shows duplicate favourite toast", async () => {
    mockApi.post.mockRejectedValueOnce({ response: { status: 409 } });
    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText("Favourite").length).toBe(2);
    });

    fireEvent.click(screen.getAllByText("Favourite")[0]);

    await waitFor(() => {
      expect(screen.getByText("Already a favourite")).toBeInTheDocument();
    });
  });
});
