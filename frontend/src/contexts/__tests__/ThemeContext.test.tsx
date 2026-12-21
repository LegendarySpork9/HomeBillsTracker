import { render, screen, fireEvent } from "@testing-library/react";
import { useContext } from "react";
import { ThemeProvider, ThemeContext } from "../ThemeContext";

const store: Record<string, string> = {};
const storageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { store[key] = String(value); }),
  removeItem: vi.fn((key: string) => { delete store[key]; }),
};
Object.defineProperty(globalThis, "localStorage", { value: storageMock, writable: true });

function clearStore() {
  Object.keys(store).forEach((key) => delete store[key]);
  storageMock.getItem.mockClear();
  storageMock.setItem.mockClear();
}

function TestConsumer() {
  const ctx = useContext(ThemeContext);
  if (!ctx) return null;
  const { dark, toggle } = ctx;
  return (
    <div>
      <span data-testid="theme">{dark ? "dark" : "light"}</span>
      <button onClick={toggle}>Toggle</button>
    </div>
  );
}

describe("ThemeContext", () => {
  beforeEach(() => {
    clearStore();
    document.documentElement.classList.remove("dark");
  });

  it("defaults to dark theme", () => {
    render(
      <ThemeProvider>
        <TestConsumer />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("theme").textContent).toBe("dark");
  });

  it("toggles between dark and light", () => {
    render(
      <ThemeProvider>
        <TestConsumer />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("theme").textContent).toBe("dark");
    fireEvent.click(screen.getByText("Toggle"));
    expect(screen.getByTestId("theme").textContent).toBe("light");
  });

  it("persists theme in localStorage", () => {
    render(
      <ThemeProvider>
        <TestConsumer />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByText("Toggle"));
    expect(storageMock.setItem).toHaveBeenCalledWith("theme", "light");
  });

  it("reads saved theme from localStorage", () => {
    store["theme"] = "light";
    render(
      <ThemeProvider>
        <TestConsumer />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("theme").textContent).toBe("light");
  });
});
