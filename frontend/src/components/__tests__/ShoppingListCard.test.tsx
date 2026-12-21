import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ShoppingListCard from "../ShoppingListCard";
import type { ShoppingListResponse } from "../../types/api";

const mockList = {
  id: 1,
  name: "Weekly shop",
  store_name: "ASDA",
  status: "draft",
  item_count: 5,
  estimated_total: 25.50,
  created_by_username: "admin",
} as ShoppingListResponse;

function renderCard(list = mockList) {
  return render(
    <MemoryRouter>
      <ShoppingListCard list={list} />
    </MemoryRouter>,
  );
}

describe("ShoppingListCard", () => {
  it("renders list name and store", () => {
    renderCard();
    expect(screen.getByText("Weekly shop")).toBeInTheDocument();
    expect(screen.getByText("ASDA")).toBeInTheDocument();
  });

  it("shows item count", () => {
    renderCard();
    expect(screen.getByText("5 items")).toBeInTheDocument();
  });

  it("shows singular item text", () => {
    renderCard({ ...mockList, item_count: 1 });
    expect(screen.getByText("1 item")).toBeInTheDocument();
  });

  it("shows estimated total", () => {
    renderCard();
    expect(screen.getByText("25.50")).toBeInTheDocument();
  });

  it("hides estimated total when null", () => {
    renderCard({ ...mockList, estimated_total: null });
    expect(screen.queryByText("25.50")).not.toBeInTheDocument();
  });

  it("shows status badge", () => {
    renderCard();
    expect(screen.getByText("draft")).toBeInTheDocument();
  });

  it("links to list detail", () => {
    renderCard();
    const link = screen.getByTestId("shopping-list-card");
    expect(link.getAttribute("href")).toBe("/shopping/1");
  });

  it("shows creator username", () => {
    renderCard();
    expect(screen.getByText("admin")).toBeInTheDocument();
  });

  it("renders different status styles", () => {
    const statuses = ["draft", "active", "purchased", "archived"];

    statuses.forEach((status) => {
      const { unmount } = renderCard({ ...mockList, status });
      expect(screen.getByText(status)).toBeInTheDocument();
      unmount();
    });
  });
});
