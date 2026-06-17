import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import DashboardPage from "./DashboardPage";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("@/features/auth/hooks/useLogout", () => ({
  useLogout: vi.fn(),
}));

function renderPage() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </ThemeProvider>,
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
    expect(screen.getByText("Welcome, Jane Doe")).toBeInTheDocument();
    expect(
      screen.getByText(/start by creating a workspace/i),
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
    expect(screen.getByText("Welcome")).toBeInTheDocument();
  });
});
