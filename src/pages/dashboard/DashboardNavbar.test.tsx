import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { DashboardNavbar } from "./DashboardNavbar";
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

function renderNavbar() {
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
          <DashboardNavbar activeId={null} onWorkspaceChange={vi.fn()} />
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

describe("DashboardNavbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
  });

  it("renders the brand name", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });

    renderNavbar();
    expect(screen.getByText("TaskFlow")).toBeInTheDocument();
  });

  it("shows the user's name when authenticated", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });

    renderNavbar();
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
  });

  it("shows the avatar circle with initials", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });

    renderNavbar();
    const avatar = screen.getByTitle("Jane Doe");
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveTextContent("JD");
  });

  it("renders the theme toggle", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });

    renderNavbar();
    expect(
      screen.getByRole("button", { name: /switch theme/i }),
    ).toBeInTheDocument();
  });

  it("renders the logout button", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });

    renderNavbar();
    expect(
      screen.getByRole("button", { name: /log out/i }),
    ).toBeInTheDocument();
  });

  it("shows loading text on logout button when pending", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });
    vi.mocked(useLogout).mockReturnValue({
      mutate: vi.fn(),
      isPending: true,
      status: "pending",
      isIdle: false,
      isError: false,
      isSuccess: false,
      data: undefined,
      error: null,
      reset: vi.fn(),
      mutateAsync: vi.fn(),
    } as unknown as ReturnType<typeof useLogout>);

    renderNavbar();
    expect(
      screen.getByRole("button", { name: /log out/i }),
    ).toHaveTextContent(/logging out/i);
  });

  it("does not crash when user is null (not authed edge case)", () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,
    });

    renderNavbar();
    expect(screen.getByText("TaskFlow")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /log out/i }),
    ).toBeInTheDocument();
  });
});
