import { render } from "@testing-library/react";
import { TableSkeleton, CardSkeleton, ListSkeleton } from "../LoadingSkeleton";

describe("TableSkeleton", () => {
  it("renders with default rows", () => {
    const { container } = render(<TableSkeleton />);
    const rows = container.querySelectorAll(".flex.gap-6");
    expect(rows.length).toBe(6);
  });

  it("renders with custom row count", () => {
    const { container } = render(<TableSkeleton rows={3} />);
    const rows = container.querySelectorAll(".flex.gap-6");
    expect(rows.length).toBe(4);
  });
});

describe("CardSkeleton", () => {
  it("renders", () => {
    const { container } = render(<CardSkeleton />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});

describe("ListSkeleton", () => {
  it("renders with default rows", () => {
    const { container } = render(<ListSkeleton />);
    const rows = container.querySelectorAll(".flex.items-center");
    expect(rows.length).toBe(5);
  });

  it("renders with custom row count", () => {
    const { container } = render(<ListSkeleton rows={2} />);
    const rows = container.querySelectorAll(".flex.items-center");
    expect(rows.length).toBe(2);
  });
});
