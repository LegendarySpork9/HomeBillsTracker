import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";

vi.mock("../../api/client", () => ({
  default: {
    get: vi.fn(),
  },
}));

import api from "../../api/client";
import ProductSearch from "../ProductSearch";

const mockApi = vi.mocked(api);

const mockProducts = [
  { id: 1, name: "Milk 2L", current_price: "1.50" },
  { id: 2, name: "Milk 1L", current_price: "0.99" },
];

describe("ProductSearch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders search input", () => {
    render(<ProductSearch storeId={1} onSelect={vi.fn()} />);
    expect(screen.getByTestId("product-search-input")).toBeInTheDocument();
  });

  it("searches after typing", async () => {
    mockApi.get.mockResolvedValue({ data: mockProducts } as never);
    render(<ProductSearch storeId={1} onSelect={vi.fn()} />);

    fireEvent.change(screen.getByTestId("product-search-input"), { target: { value: "milk" } });

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith("/products?store_id=1&search=milk");
    });
  });

  it("calls onSelect when product clicked", async () => {
    mockApi.get.mockResolvedValue({ data: mockProducts } as never);
    const onSelect = vi.fn();
    render(<ProductSearch storeId={1} onSelect={onSelect} />);

    fireEvent.change(screen.getByTestId("product-search-input"), { target: { value: "milk" } });

    await waitFor(() => {
      expect(screen.getByText("Milk 2L")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Milk 2L"));
    expect(onSelect).toHaveBeenCalledWith(mockProducts[0]);
  });

  it("shows no results message", async () => {
    mockApi.get.mockResolvedValue({ data: [] } as never);
    render(<ProductSearch storeId={1} onSelect={vi.fn()} />);

    fireEvent.change(screen.getByTestId("product-search-input"), { target: { value: "xyz" } });

    await waitFor(() => {
      expect(screen.getByText("No products found")).toBeInTheDocument();
    });
  });
});
