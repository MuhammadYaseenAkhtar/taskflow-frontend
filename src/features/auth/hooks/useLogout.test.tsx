import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useLogout } from "./useLogout";
import { logout } from "@/features/auth/api/auth.api";

vi.mock("@/features/auth/api/auth.api", () => ({
  logout: vi.fn(),
}));

const mockNavigate = vi.fn();
vi.mock("react-router", async () => ({
  ...(await vi.importActual<typeof import("react-router")>("react-router")),
  useNavigate: () => mockNavigate,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn() },
}));

/** Test component that exposes the logout mutation via a button. */
function LogoutTest() {
  const logoutMutation = useLogout();
  return (
    <button
      onClick={() => logoutMutation.mutate()}
      disabled={logoutMutation.isPending}
    >
      {logoutMutation.isPending ? "Logging out…" : "Log out"}
    </button>
  );
}

function renderLogout() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LogoutTest />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("useLogout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls the logout API when triggered", async () => {
    vi.mocked(logout).mockResolvedValueOnce(undefined);
    renderLogout();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(logout).toHaveBeenCalledTimes(1);
    });
  });

  it("shows loading state while logging out", async () => {
    let resolvePromise!: () => void;
    vi.mocked(logout).mockImplementationOnce(
      () => new Promise((resolve) => { resolvePromise = resolve; }),
    );

    renderLogout();
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: /log out/i });

    await user.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent(/logging out/i);
    });

    resolvePromise();
  });

  it("navigates to /auth/login on success", async () => {
    vi.mocked(logout).mockResolvedValueOnce(undefined);
    renderLogout();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/auth/login", {
        replace: true,
      });
    });
  });

  it("does not navigate on failure", async () => {
    vi.mocked(logout).mockRejectedValueOnce(new Error("Logout failed"));
    renderLogout();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});
