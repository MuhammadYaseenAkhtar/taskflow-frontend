import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "@/features/auth/hooks/useAuth";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

function renderProtected(authed: boolean, loading = false) {
  vi.mocked(useAuth).mockReturnValue({
    user: authed ? { id: "1", name: "Test", email: "test@test.com", avatarUrl: null, createdAt: "2024-01-01" } : null,
    isLoading: loading,
    isAuthenticated: authed,
    error: null,
  });

  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <ProtectedRoute>
        <div>Protected content</div>
      </ProtectedRoute>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders children when authenticated", () => {
    renderProtected(true);
    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("redirects to /auth/login when not authenticated", () => {
    renderProtected(false);
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("shows loading state while checking auth", () => {
    renderProtected(false, true);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });
});
