import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useAuth } from "./useAuth";
import { getMe } from "@/features/auth/api/auth.api";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/auth/api/auth.api", () => ({
  getMe: vi.fn(),
}));

/** Test component that renders the hook's return values. */
function AuthTest() {
  const { user, isLoading, isAuthenticated, error } = useAuth();

  if (isLoading) return <div>Loading</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!isAuthenticated) return <div>Not authenticated</div>;
  return <div>User: {user!.name}</div>;
}

function renderAuth() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthTest />
    </QueryClientProvider>,
  );
}

const mockUser = {
  id: "1",
  name: "Test User",
  email: "test@example.com",
  avatarUrl: null,
  createdAt: "2024-01-01T00:00:00Z",
};

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns user data when authenticated", async () => {
    vi.mocked(getMe).mockResolvedValueOnce(mockUser);
    renderAuth();

    expect(await screen.findByText("User: Test User")).toBeInTheDocument();
  });

  it("returns isAuthenticated=false on 401", async () => {
    vi.mocked(getMe).mockRejectedValueOnce(
      new ApiError("Unauthorized", 401, null),
    );
    renderAuth();

    expect(
      await screen.findByText("Not authenticated"),
    ).toBeInTheDocument();
  });

  it("suppresses 401 errors (returns null)", async () => {
    vi.mocked(getMe).mockRejectedValueOnce(
      new ApiError("Unauthorized", 401, null),
    );
    renderAuth();

    await waitFor(() => {
      expect(screen.queryByText(/Error/i)).not.toBeInTheDocument();
    });
  });

  it("surfaces non-401 errors", async () => {
    vi.mocked(getMe).mockRejectedValueOnce(
      new ApiError("Server error", 500, null),
    );
    renderAuth();

    expect(
      await screen.findByText("Error: Server error"),
    ).toBeInTheDocument();
  });

  it("surfaces unexpected errors", async () => {
    vi.mocked(getMe).mockRejectedValueOnce(new Error("Network error"));
    renderAuth();

    expect(
      await screen.findByText("Error: Network error"),
    ).toBeInTheDocument();
  });
});
