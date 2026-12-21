import { render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import HealthCard from "../HealthCard";

const mockHealthData = {
  status: "healthy",
  database: { connected: true, mode: "wal" },
  disk: { total_gb: 256, used_gb: 12, free_gb: 244 },
  backup: { last_run: "2026-12-15T00:00:00Z", success: true, location: "/backups" },
  vault: { connected: true, authenticated: true },
};

vi.mock("../../api/client", () => ({
  default: {
    get: vi.fn(),
  },
}));

import api from "../../api/client";
const mockApi = vi.mocked(api);

describe("HealthCard", () => {
  it("renders health data", async () => {
    mockApi.get.mockResolvedValueOnce({ data: mockHealthData } as never);
    render(<HealthCard />);

    await waitFor(() => {
      expect(screen.getByTestId("health-card")).toBeInTheDocument();
    });
    expect(screen.getByText("healthy")).toBeInTheDocument();
    expect(screen.getByText("244 GB free of 256 GB")).toBeInTheDocument();
  });

  it("shows error state", async () => {
    mockApi.get.mockRejectedValueOnce(new Error("fail"));
    render(<HealthCard />);

    await waitFor(() => {
      expect(screen.getByText("Failed to load health data")).toBeInTheDocument();
    });
  });

  it("shows degraded status", async () => {
    mockApi.get.mockResolvedValueOnce({
      data: { ...mockHealthData, status: "degraded" },
    } as never);
    render(<HealthCard />);

    await waitFor(() => {
      expect(screen.getByText("degraded")).toBeInTheDocument();
    });
  });
});
