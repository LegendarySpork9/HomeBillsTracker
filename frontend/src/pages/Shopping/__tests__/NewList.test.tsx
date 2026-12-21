import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import api from "../../../api/client";
import NewList from "../NewList";

const mockApi = vi.mocked(api);

const mockStores = [
  { id: 1, name: "ASDA" },
  { id: 2, name: "Tesco" },
];

function renderComponent() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <NewList />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("NewList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockImplementation(((url: string) => {
      if (url === "/stores") return Promise.resolve({ data: mockStores });
      if (url === "/shopping-lists") return Promise.resolve({ data: [] });
      if (url === "/favourites") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    }) as never);
  });

  it("renders form with store select", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("ASDA")).toBeInTheDocument();
    });

    expect(screen.getByText("Tesco")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g. Weekly shop")).toBeInTheDocument();
  });

  it("creates an empty list", async () => {
    mockApi.post.mockResolvedValueOnce({ data: { id: 1 } } as never);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("ASDA")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("e.g. Weekly shop"), { target: { value: "My List" } });

    const selects = screen.getAllByRole("combobox");
    const storeSelect = selects.find((s) => s.querySelector('option[value="1"]'));
    fireEvent.change(storeSelect!, { target: { value: "1" } });

    fireEvent.click(screen.getByText("Create Empty List"));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith("/shopping-lists", {
        name: "My List",
        store_id: 1,
        list_organisation: "grouped_by_category",
      });
    });
  });

  it("has build from regulars button", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Build from My Regulars")).toBeInTheDocument();
    });
  });

  it("disables build from regulars when no store selected", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Build from My Regulars")).toBeInTheDocument();
    });

    expect(screen.getByText("Build from My Regulars")).toBeDisabled();
  });

  it("disables build from regulars when no favourites for selected store", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("ASDA")).toBeInTheDocument();
    });

    const selects = screen.getAllByRole("combobox");
    const storeSelect = selects.find((s) => s.querySelector('option[value="1"]'));
    fireEvent.change(storeSelect!, { target: { value: "1" } });

    expect(screen.getByText("Build from My Regulars")).toBeDisabled();
  });

  it("enables build from regulars when favourites exist for store", async () => {
    mockApi.get.mockImplementation(((url: string) => {
      if (url === "/stores") return Promise.resolve({ data: mockStores });
      if (url === "/shopping-lists") return Promise.resolve({ data: [] });
      if (url === "/favourites") return Promise.resolve({ data: [
        { id: 1, product_id: 1, product_name: "Milk", store_name: "ASDA", typical_quantity: 1 },
      ] });
      return Promise.resolve({ data: [] });
    }) as never);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("ASDA")).toBeInTheDocument();
    });

    const selects = screen.getAllByRole("combobox");
    const storeSelect = selects.find((s) => s.querySelector('option[value="1"]'));
    fireEvent.change(storeSelect!, { target: { value: "1" } });

    expect(screen.getByText("Build from My Regulars")).not.toBeDisabled();
  });

  it("shows repeat last shop section with previous lists", async () => {
    mockApi.get.mockImplementation(((url: string) => {
      if (url === "/stores") return Promise.resolve({ data: mockStores });
      if (url === "/shopping-lists") return Promise.resolve({ data: [
        { id: 1, name: "Last Week", store_name: "ASDA", item_count: 5 },
      ] });
      if (url === "/favourites") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    }) as never);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Repeat a Previous Shop")).toBeInTheDocument();
    });

    expect(screen.getByText("Last Week")).toBeInTheDocument();
    expect(screen.getByText("Clone")).toBeInTheDocument();
  });

  it("clones a previous list", async () => {
    mockApi.get.mockImplementation(((url: string) => {
      if (url === "/stores") return Promise.resolve({ data: mockStores });
      if (url === "/shopping-lists") return Promise.resolve({ data: [
        { id: 5, name: "Old Shop", store_name: "Tesco", item_count: 3 },
      ] });
      if (url === "/favourites") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    }) as never);
    mockApi.post.mockResolvedValueOnce({ data: { id: 6 } } as never);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText("Clone")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Clone"));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith("/shopping-lists/5/clone");
    });
  });
});
