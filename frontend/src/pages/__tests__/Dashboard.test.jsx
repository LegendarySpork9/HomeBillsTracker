import { render, screen } from "@testing-library/react";
import Dashboard from "../Dashboard";

describe("Dashboard", () => {
  it("renders dashboard heading", () => {
    render(<Dashboard />);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("renders welcome text", () => {
    render(<Dashboard />);
    expect(screen.getByText(/Welcome to Home Bills Tracker/)).toBeInTheDocument();
  });
});
