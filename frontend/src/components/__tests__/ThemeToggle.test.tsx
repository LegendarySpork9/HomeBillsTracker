import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeProvider } from "../../contexts/ThemeContext";
import ThemeToggle from "../ThemeToggle";

const store: Record<string, string> = {};
const storageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { store[key] = String(value); }),
  removeItem: vi.fn((key: string) => { delete store[key]; }),
};
Object.defineProperty(globalThis, "localStorage", { value: storageMock, writable: true });

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    Object.keys(store).forEach((key) => delete store[key]);
    document.documentElement.classList.remove("dark");
  });

  it("renders toggle button", () => {
    renderToggle();
    expect(screen.getByTestId("theme-toggle")).toBeInTheDocument();
  });

  it("has accessible aria-label", () => {
    renderToggle();
    expect(screen.getByTestId("theme-toggle")).toHaveAttribute("aria-label");
  });

  it("toggles on click and changes aria-label", () => {
    renderToggle();
    const button = screen.getByTestId("theme-toggle");
    const initialLabel = button.getAttribute("aria-label");
    fireEvent.click(button);
    expect(button.getAttribute("aria-label")).not.toBe(initialLabel);
  });
});
