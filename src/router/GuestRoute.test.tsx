import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import GuestRoute from "./GuestRoute";
import { useAuth } from "@/features/auth/hooks/useAuth";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

function renderGuest(authed: boolean, loading = false) {
  vi.mocked(useAuth).mockReturnValue({
    user: authed ? { id: "1", name: "Test", email: "test@test.com", avatarUrl: null, createdAt: "2024-01-01" } : null,
    isLoading: loading,
    isAuthenticated: authed,
    error: null,
  });

  return render(
    <MemoryRouter initialEntries={["/auth/login"]}>
      <GuestRoute>
        <div>Guest content</div>
      </GuestRoute>
    </MemoryRouter>,
  );
}

describe("GuestRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders children when not authenticated", () => {
    renderGuest(false);
    expect(screen.getByText("Guest content")).toBeInTheDocument();
  });

  it("redirects to /dashboard when authenticated", () => {
    renderGuest(true);
    expect(screen.queryByText("Guest content")).not.toBeInTheDocument();
  });

  it("shows loading state while checking auth", () => {
    renderGuest(false, true);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(screen.queryByText("Guest content")).not.toBeInTheDocument();
  });
});
