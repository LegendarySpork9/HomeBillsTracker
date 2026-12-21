import { useContext } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";

import { ToastContext, ToastProvider } from "../ToastContext";
import type { ToastContextType } from "../../types/contexts";

function TestConsumer({ message = "Test message", type = "error" }: { message?: string; type?: string }) {
  const ctx = useContext(ToastContext) as ToastContextType;

  return (
    <div>
      <button data-testid="add" onClick={() => ctx.addToast(message, type as "error" | "success" | "warning")}>Add</button>
      <span data-testid="child">Child content</span>
    </div>
  );
}

function MultiConsumer() {
  const ctx = useContext(ToastContext) as ToastContextType;

  return (
    <div>
      <button data-testid="add-first" onClick={() => ctx.addToast("First toast", "error")}>First</button>
      <button data-testid="add-second" onClick={() => ctx.addToast("Second toast", "success")}>Second</button>
    </div>
  );
}

describe("ToastContext", () => {
  it("renders children without toasts initially", () => {
    render(
      <ToastProvider>
        <TestConsumer />
      </ToastProvider>,
    );

    expect(screen.getByTestId("child").textContent).toBe("Child content");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("addToast shows a toast message", () => {
    render(
      <ToastProvider>
        <TestConsumer message="Hello toast" />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByTestId("add"));

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Hello toast")).toBeInTheDocument();
  });

  it("removeToast removes a toast via close button", () => {
    render(
      <ToastProvider>
        <TestConsumer message="Dismiss me" />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByTestId("add"));
    expect(screen.getByText("Dismiss me")).toBeInTheDocument();

    const alert = screen.getByRole("alert");
    const closeButton = within(alert).getByRole("button");
    fireEvent.click(closeButton);

    expect(screen.queryByText("Dismiss me")).not.toBeInTheDocument();
  });

  it("multiple toasts stack", () => {
    render(
      <ToastProvider>
        <MultiConsumer />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByTestId("add-first"));
    fireEvent.click(screen.getByTestId("add-second"));

    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    expect(screen.getByText("First toast")).toBeInTheDocument();
    expect(screen.getByText("Second toast")).toBeInTheDocument();
  });

  it("error toast has red styling", () => {
    render(
      <ToastProvider>
        <TestConsumer message="Error toast" type="error" />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByTestId("add"));

    const alert = screen.getByRole("alert");
    expect(alert.className).toContain("bg-red");
  });

  it("success toast has green styling", () => {
    render(
      <ToastProvider>
        <TestConsumer message="Success toast" type="success" />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByTestId("add"));

    const alert = screen.getByRole("alert");
    expect(alert.className).toContain("bg-green");
  });
});
