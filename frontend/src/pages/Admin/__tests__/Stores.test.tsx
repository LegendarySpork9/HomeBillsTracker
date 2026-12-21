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
import Stores from "../Stores";

const mockApi = vi.mocked(api);

const mockStores = [
  { id: 1, name: "ASDA", is_preseeded: true, is_active: true },
  { id: 2, name: "Tesco", is_preseeded: true, is_active: true },
  { id: 3, name: "My Store", is_preseeded: false, is_active: false },
];

function renderStores() {
  return render(
    <ToastProvider>
      <Stores />
    </ToastProvider>,
  );
}

describe("Stores", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockResolvedValue({ data: mockStores } as never);
  });

  it("renders store table after loading", async () => {
    renderStores();

    await waitFor(() => {
      expect(screen.getByText("ASDA")).toBeInTheDocument();
    });

    expect(screen.getByText("Tesco")).toBeInTheDocument();
    expect(screen.getByText("My Store")).toBeInTheDocument();
  });

  it("shows active and inactive status", async () => {
    renderStores();

    await waitFor(() => {
      expect(screen.getAllByText("Active").length).toBe(2);
    });

    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("creates a new store", async () => {
    mockApi.post.mockResolvedValueOnce({ data: { id: 4, name: "New Store", is_preseeded: false, is_active: true } } as never);
    renderStores();

    await waitFor(() => {
      expect(screen.getByPlaceholderText("New store name")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("New store name"), { target: { value: "New Store" } });
    fireEvent.click(screen.getByText("Add Store"));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith("/stores", { name: "New Store" });
    });
  });

  it("shows error on duplicate store name", async () => {
    mockApi.post.mockRejectedValueOnce({
      response: { data: { detail: "Store name already exists" } },
    });
    renderStores();

    await waitFor(() => {
      expect(screen.getByPlaceholderText("New store name")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("New store name"), { target: { value: "ASDA" } });
    fireEvent.click(screen.getByText("Add Store"));

    await waitFor(() => {
      expect(screen.getAllByText("Store name already exists").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("enters edit mode with save and cancel in actions column", async () => {
    renderStores();

    await waitFor(() => {
      expect(screen.getAllByTitle("Edit").length).toBe(1);
    });

    fireEvent.click(screen.getAllByTitle("Edit")[0]);
    expect(screen.getByTitle("Save")).toBeInTheDocument();
    expect(screen.getByTitle("Cancel")).toBeInTheDocument();
  });

  it("toggles store active status", async () => {
    mockApi.patch.mockResolvedValueOnce({ data: {} } as never);
    renderStores();

    await waitFor(() => {
      expect(screen.getAllByTitle("Deactivate").length).toBe(2);
    });

    fireEvent.click(screen.getAllByTitle("Deactivate")[0]);

    await waitFor(() => {
      expect(mockApi.patch).toHaveBeenCalledWith("/stores/1", { is_active: false });
    });
  });

  it("shows delete button only for non-preseeded stores", async () => {
    renderStores();

    await waitFor(() => {
      expect(screen.getAllByTitle("Delete").length).toBe(1);
    });
  });

  it("shows confirmation modal on delete click", async () => {
    renderStores();

    await waitFor(() => {
      expect(screen.getByTitle("Delete")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle("Delete"));
    expect(screen.getByTestId("delete-modal")).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument();
    expect(screen.getAllByText("My Store").length).toBe(2);
  });

  it("deletes store after confirmation", async () => {
    mockApi.delete.mockResolvedValueOnce({} as never);
    renderStores();

    await waitFor(() => {
      expect(screen.getByTitle("Delete")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle("Delete"));
    fireEvent.click(screen.getByText("Delete", { selector: "button.bg-red-600" }));

    await waitFor(() => {
      expect(mockApi.delete).toHaveBeenCalledWith("/stores/3");
    });
  });

  it("cancels delete modal", async () => {
    renderStores();

    await waitFor(() => {
      expect(screen.getByTitle("Delete")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle("Delete"));
    expect(screen.getByTestId("delete-modal")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-modal")).not.toBeInTheDocument();
  });
});
