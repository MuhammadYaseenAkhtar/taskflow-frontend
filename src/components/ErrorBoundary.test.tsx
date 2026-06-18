import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

/**
 * A component that intentionally throws an error when rendered.
 * Used to test that the ErrorBoundary correctly catches and handles crashes.
 */
const Bomb = ({ shouldThrow = false }: { shouldThrow?: boolean }) => {
  if (shouldThrow) {
    throw new Error("KABOOM!");
  }
  return <div>Safe Content</div>;
};

describe("ErrorBoundary", () => {
  beforeEach(() => {
    // Silence console.error during tests to keep logs clean when testing intentional crashes
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders children when there is no error", () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Safe Content")).toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
  });

  it("renders fallback UI when a child component crashes", () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/KABOOM!/i)).toBeInTheDocument();
  });

  it("resets the error state when 'Try again' is clicked", () => {
    const { rerender } = render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );

    // Verify it crashed
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();

    // 1. First, defuse the bomb (simulating the "fix")
    // We rerender the boundary with the same bomb, but now it's safe.
    // React won't actually show the safe content yet because the boundary is still in 'error' state.
    rerender(
      <ErrorBoundary>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );

    // 2. Now click "Try again" to clear the boundary state
    const retryButton = screen.getByRole("button", { name: /try again/i });
    fireEvent.click(retryButton);

    // 3. Now it should successfully render the safe content
    expect(screen.getByText("Safe Content")).toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
  });

  it("renders a custom fallback if provided via props", () => {
    const customFallback = (error: Error, reset: () => void) => (
      <div>
        <p>Custom Error: {error.message}</p>
        <button onClick={reset}>Reset Me</button>
      </div>
    );

    render(
      <ErrorBoundary fallback={customFallback}>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Custom Error: KABOOM!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reset me/i })).toBeInTheDocument();
  });
});
