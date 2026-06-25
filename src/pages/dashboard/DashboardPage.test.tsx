import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import DashboardPage from "./DashboardPage";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  env: { VITE_API_URL: "http://localhost:3000" },
}));

vi.mock("@/features/auth/hooks/useLogout", () => ({
  useLogout: vi.fn(),
}));

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

const mockUser = {
  id: "1",
  name: "Jane Doe",
  email: "jane@example.com",
  avatarUrl: null,
  createdAt: "2024-01-01T00:00:00Z",
};

function mockUseLogoutDefault() {
  vi.mocked(useLogout).mockReturnValue({
    mutate: vi.fn(),
    isPending: false,
    status: "idle",
    isIdle: true,
    isError: false,
    isSuccess: false,
    data: undefined,
    error: null,
    reset: vi.fn(),
    mutateAsync: vi.fn(),
  } as unknown as ReturnType<typeof useLogout>);
}

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseLogoutDefault();
  });

  it("shows loading state while checking auth", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isLoading: true,
      isAuthenticated: false,
      error: null,
    });

    renderPage();
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("renders the navbar and welcome message when authenticated", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });

    renderPage();
    expect(screen.getByText("TaskFlow")).toBeInTheDocument();
    expect(screen.getByText("Welcome back, Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("jane@example.com")).toBeInTheDocument();
    expect(
      screen.getByText("Select or create a workspace to get started."),
    ).toBeInTheDocument();
  });

  it("handles missing user gracefully (edge case)", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,
    });

    renderPage();
    expect(screen.getByText("TaskFlow")).toBeInTheDocument();
    expect(
      screen.getByText("Select or create a workspace to get started."),
    ).toBeInTheDocument();
    // No user-specific greeting when user is null
    expect(screen.queryByText(/Welcome/)).not.toBeInTheDocument();
  });
});
