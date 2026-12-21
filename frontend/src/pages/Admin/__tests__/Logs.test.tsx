import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { ToastProvider } from "../../../contexts/ToastContext";

vi.mock("../../../api/client", () => ({
  default: {
    get: vi.fn(),
  },
}));

import api from "../../../api/client";
import Logs from "../Logs";

const mockApi = vi.mocked(api);

const mockLogsResponse = {
  entries: [
    {
      timestamp: "2026-12-20 10:30:45,123",
      level: "WARNING",
      source: "backend.routers.auth",
      message: "Failed login attempt.",
      detail: null,
    },
    {
      timestamp: "2026-12-20 10:31:00,456",
      level: "ERROR",
      source: "backend.services.backup",
      message: "Backup failed.",
      detail: "Traceback (most recent call last):\n  OSError: No space left",
    },
    {
      timestamp: "2026-12-20 10:32:00,789",
      level: "INFO",
      source: "backend.main",
      message: "Backup scheduler started.",
      detail: null,
    },
  ],
  total: 3,
  page: 1,
  page_size: 50,
  total_pages: 1,
};

const emptyLogsResponse = {
  entries: [],
  total: 0,
  page: 1,
  page_size: 50,
  total_pages: 1,
};

function renderLogs() {
  return render(
    <ToastProvider>
      <Logs />
    </ToastProvider>,
  );
}

describe("Logs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.get.mockResolvedValue({ data: mockLogsResponse } as never);
  });

  it("renders log entries after load", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("Failed login attempt.")).toBeInTheDocument();
    });

    expect(screen.getByText("Backup failed.")).toBeInTheDocument();
    expect(screen.getByText("Backup scheduler started.")).toBeInTheDocument();
  });

  it("renders level badges", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getAllByText("WARNING").length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getAllByText("ERROR").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("INFO").length).toBeGreaterThanOrEqual(1);
  });

  it("shows entry count", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("3 entries")).toBeInTheDocument();
    });
  });

  it("shows empty state", async () => {
    mockApi.get.mockResolvedValue({ data: emptyLogsResponse } as never);
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("No log entries found.")).toBeInTheDocument();
    });
  });

  it("expands row with detail on click", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("Backup failed.")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Backup failed.").closest("tr")!);

    await waitFor(() => {
      expect(screen.getByText(/Traceback/)).toBeInTheDocument();
    });
  });

  it("does not expand row without detail", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("Failed login attempt.")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Failed login attempt.").closest("tr")!);
    expect(screen.queryByText(/Traceback/)).not.toBeInTheDocument();
  });

  it("renders filter controls", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("System Logs")).toBeInTheDocument();
    });

    expect(screen.getByPlaceholderText("Search logs...")).toBeInTheDocument();
    expect(screen.getByText("Refresh")).toBeInTheDocument();
  });

  it("renders level filter options", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("System Logs")).toBeInTheDocument();
    });

    const select = screen.getByDisplayValue("ALL");
    expect(select).toBeInTheDocument();
  });

  it("does not show pagination when only one page", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("Failed login attempt.")).toBeInTheDocument();
    });

    expect(screen.queryByText("Previous")).not.toBeInTheDocument();
    expect(screen.queryByText("Next")).not.toBeInTheDocument();
  });

  it("shows pagination when multiple pages", async () => {
    mockApi.get.mockResolvedValue({
      data: { ...mockLogsResponse, total: 100, total_pages: 2 },
    } as never);
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("Previous")).toBeInTheDocument();
    });

    expect(screen.getByText("Next")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("formats timestamp without milliseconds", async () => {
    renderLogs();

    await waitFor(() => {
      expect(screen.getByText("2026-12-20 10:30:45")).toBeInTheDocument();
    });
  });
});
