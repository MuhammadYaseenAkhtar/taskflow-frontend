import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import DashboardPage from "./DashboardPage";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { useWorkspaceStats } from "@/features/dashboard/hooks/useWorkspaceStats";
import { useWorkspaceStore } from "@/store/workspace";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  env: { VITE_API_URL: "http://localhost:3000" },
}));

vi.mock("@/features/auth/hooks/useLogout", () => ({
  useLogout: vi.fn(),
}));

vi.mock("@/features/dashboard/hooks/useWorkspaceStats", () => ({
  useWorkspaceStats: vi.fn(),
}));

vi.mock("@/store/workspace", () => ({
  useWorkspaceStore: vi.fn(),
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

function mockUseWorkspaceStatsDefault() {
  vi.mocked(useWorkspaceStats).mockReturnValue({
    workspaces: [
      { id: "ws-1", name: "Alpha", role: "OWNER", createdAt: "2024-06-01T00:00:00Z" },
      { id: "ws-2", name: "Beta", role: "MEMBER", createdAt: "2024-06-15T00:00:00Z" },
      { id: "ws-3", name: "Gamma", role: "OWNER", createdAt: "2024-07-01T00:00:00Z" },
      { id: "ws-4", name: "Delta", role: "OWNER", createdAt: "2024-07-15T00:00:00Z" },
      { id: "ws-5", name: "Epsilon", role: "MEMBER", createdAt: "2024-08-01T00:00:00Z" },
    ],
    total: 5,
    owned: 3,
    member: 2,
    isLoading: false,
    error: null,
  });
}

function mockUseWorkspaceStoreDefault() {
  vi.mocked(useWorkspaceStore).mockImplementation((selector) => {
    const store = { activeId: "ws-1", setActiveId: vi.fn() };
    return selector(store);
  });
}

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
    mockUseWorkspaceStatsDefault();
    mockUseWorkspaceStoreDefault();
  });

  it("shows loading state while checking auth", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isLoading: true,
      isAuthenticated: false,
      error: null,
    });

    renderPage();
    expect(screen.getByText("TaskFlow")).toBeInTheDocument();
    expect(screen.queryByText(/Welcome/)).not.toBeInTheDocument();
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
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Total workspaces")).toBeInTheDocument();
    expect(screen.getByText("Owned")).toBeInTheDocument();
    expect(screen.getByText("As member")).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
    // Workspace cards grid
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.getByText("Gamma")).toBeInTheDocument();
    expect(screen.getByText("Workspaces")).toBeInTheDocument();
    expect(screen.getByText("Active workspace")).toBeInTheDocument();
    expect(screen.getAllByText("Alpha").length).toBeGreaterThanOrEqual(1);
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
    // Stats and cards still render even without user
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Workspaces")).toBeInTheDocument();
    expect(screen.getByText("Active workspace")).toBeInTheDocument();
    expect(screen.getAllByText("Alpha").length).toBeGreaterThanOrEqual(1);
    // No user-specific greeting when user is null
    expect(screen.queryByText(/Welcome/)).not.toBeInTheDocument();
  });
});
