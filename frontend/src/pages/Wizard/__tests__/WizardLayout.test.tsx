import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ToastProvider } from "../../../contexts/ToastContext";
import WizardLayout from "../WizardLayout";
import api from "../../../api/client";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockApi = vi.mocked(api);

const mockStores = [
  { id: 1, name: "ASDA", is_preseeded: true },
  { id: 2, name: "Tesco", is_preseeded: true },
];

const mockBillTypes = [
  { id: 1, name: "Electricity", slug: "electricity" },
  { id: 2, name: "Gas", slug: "gas" },
];

function setupApiMocks() {
  mockApi.get.mockImplementation(((url: string) => {

    if (url === "/wizard/status") {
      return Promise.resolve({ data: { complete: false } });
    }

    if (url === "/wizard/stores") {
      return Promise.resolve({ data: mockStores });
    }

    if (url === "/wizard/bill-types") {
      return Promise.resolve({ data: mockBillTypes });
    }

    return Promise.reject(new Error("Unknown URL"));
  }) as never);
}

function renderWizard() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <WizardLayout />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("WizardLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loading state initially", () => {
    mockApi.get.mockImplementation(() => new Promise(() => {}) as never);

    renderWizard();

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("renders first step after data loads", async () => {
    setupApiMocks();

    renderWizard();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Step 1 of 7: Admin Account")).toBeInTheDocument();
    expect(screen.getByText("Setup Wizard")).toBeInTheDocument();
  });

  it("navigates to next step on Continue click", async () => {
    setupApiMocks();

    renderWizard();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Step 1 of 7: Admin Account")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Continue"));

    expect(screen.getByText("Step 2 of 7: Property")).toBeInTheDocument();
  });

  it("navigates back on Back click", async () => {
    setupApiMocks();

    renderWizard();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByText("Step 2 of 7: Property")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Back"));
    expect(screen.getByText("Step 1 of 7: Admin Account")).toBeInTheDocument();
  });

  it("Back button is hidden on first step", async () => {
    setupApiMocks();

    renderWizard();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    const backButton = screen.getByText("Back");
    expect(backButton).toBeDisabled();
  });

  it("shows Complete Setup on last step", async () => {
    setupApiMocks();

    renderWizard();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    for (let i = 0; i < 6; i++) {
      fireEvent.click(screen.getByText("Continue"));
    }

    expect(screen.getByText("Step 7 of 7: Summary")).toBeInTheDocument();
    expect(screen.getByText("Complete Setup")).toBeInTheDocument();
    expect(screen.queryByText("Continue")).not.toBeInTheDocument();
  });

  it("shows error on data load failure", async () => {
    mockApi.get.mockRejectedValue(new Error("Network error"));

    renderWizard();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    expect(screen.getAllByText("Failed to load setup data").length).toBeGreaterThanOrEqual(1);
  });
});
