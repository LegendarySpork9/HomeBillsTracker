import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

import api from "../../../api/client";
import Settings from "../Settings";

const mockSettings = [
  { key: "currency", value: "GBP" },
  { key: "backup_location", value: "/data/backups" },
];

const mockBillTypes = [
  { id: 1, name: "Electricity", slug: "electricity", is_enabled: true },
  { id: 2, name: "Gas", slug: "gas", is_enabled: false },
  { id: 3, name: "Water", slug: "water", is_enabled: true },
];

function renderSettings() {
  return render(
    <ToastProvider>
      <Settings />
    </ToastProvider>,
  );
}

describe("Settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url === "/settings") {
        return Promise.resolve({ data: mockSettings });
      }

      if (url === "/settings/bill-types/all") {
        return Promise.resolve({ data: mockBillTypes });
      }

      return Promise.reject(new Error("unknown url"));
    });
  });

  it("renders settings list after load", async () => {
    renderSettings();

    await waitFor(() => {
      expect(screen.getByText("Currency")).toBeInTheDocument();
    });

    expect(screen.getByText("GBP")).toBeInTheDocument();
    expect(screen.getByText("Backup Location")).toBeInTheDocument();
    expect(screen.getByText("/data/backups")).toBeInTheDocument();
  });

  it("renders bill type chips", async () => {
    renderSettings();

    await waitFor(() => {
      expect(screen.getByText("Electricity")).toBeInTheDocument();
    });

    expect(screen.getByText("Gas")).toBeInTheDocument();
    expect(screen.getByText("Water")).toBeInTheDocument();
  });

  it("shows edit form when edit button clicked", async () => {
    renderSettings();

    await waitFor(() => {
      expect(screen.getAllByTitle("Edit").length).toBe(2);
    });

    fireEvent.click(screen.getAllByTitle("Edit")[0]);
    expect(screen.getByDisplayValue("GBP")).toBeInTheDocument();
    expect(screen.getByTitle("Save")).toBeInTheDocument();
    expect(screen.getByTitle("Cancel")).toBeInTheDocument();
  });

  it("cancels edit", async () => {
    renderSettings();

    await waitFor(() => {
      expect(screen.getAllByTitle("Edit").length).toBe(2);
    });

    fireEvent.click(screen.getAllByTitle("Edit")[0]);
    fireEvent.click(screen.getByTitle("Cancel"));
    expect(screen.queryByTitle("Save")).not.toBeInTheDocument();
  });

  it("saves a setting", async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    renderSettings();

    await waitFor(() => {
      expect(screen.getAllByTitle("Edit").length).toBe(2);
    });

    fireEvent.click(screen.getAllByTitle("Edit")[0]);
    fireEvent.change(screen.getByDisplayValue("GBP"), { target: { value: "USD" } });
    fireEvent.click(screen.getByTitle("Save"));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/settings/currency", { value: "USD" });
    });
  });

  it("toggles bill type", async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    renderSettings();

    await waitFor(() => {
      expect(screen.getByText("Gas")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Gas"));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith("/settings/bill-types/2", { is_enabled: true });
    });
  });

  it("shows no settings message when empty", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/settings") {
        return Promise.resolve({ data: [] });
      }

      if (url === "/settings/bill-types/all") {
        return Promise.resolve({ data: [] });
      }

      return Promise.reject(new Error("unknown url"));
    });

    renderSettings();

    await waitFor(() => {
      expect(screen.getByText("No settings configured.")).toBeInTheDocument();
    });
  });
});
