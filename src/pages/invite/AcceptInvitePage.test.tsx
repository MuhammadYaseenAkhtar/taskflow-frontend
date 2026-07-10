import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import AcceptInvitePage from "./AcceptInvitePage";
import { acceptInvite } from "@/features/invites/api/invites.api";
import { ApiError } from "@/lib/api-error";
import { toast } from "sonner";

vi.mock("@/features/invites/api/invites.api", () => ({
  acceptInvite: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockNavigate = vi.fn();
const mockUseAuth = vi.fn();

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("react-router", async () => ({
  ...(await vi.importActual<typeof import("react-router")>("react-router")),
  useNavigate: () => mockNavigate,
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
      <MemoryRouter initialEntries={["/invites/accept/test-token"]}>
        <Routes>
          <Route path="/invites/accept/:token" element={<AcceptInvitePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AcceptInvitePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("auth loading state", () => {
    it("shows a loading spinner while checking authentication", () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: true,
      });

      renderPage();

      expect(
        screen.getByLabelText("Checking authentication"),
      ).toBeInTheDocument();
    });
  });

  describe("not logged in", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    });

    it("shows the login prompt with a link to /auth/login with redirect", () => {
      renderPage();

      expect(
        screen.getByText(/you need to be logged in/i),
      ).toBeInTheDocument();

      const loginLink = screen.getByRole("link", { name: /log in to accept/i });
      expect(loginLink).toHaveAttribute(
        "href",
        "/auth/login?redirect=/invites/accept/test-token",
      );
    });

    it("shows a sign up link", () => {
      renderPage();

      const signUpLink = screen.getByRole("link", { name: /sign up/i });
      expect(signUpLink).toHaveAttribute("href", "/auth/register");
    });
  });

  describe("logged in", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { email: "test@example.com" },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    it("shows the accept invitation button", () => {
      renderPage();

      const acceptButton = screen.getByRole("button", {
        name: /accept invitation/i,
      });
      expect(acceptButton).toBeInTheDocument();
      expect(acceptButton).not.toBeDisabled();
    });

    it("calls acceptInvite with token and user email on click", async () => {
      vi.mocked(acceptInvite).mockResolvedValueOnce({
        workspaceId: "ws-1",
      });

      renderPage();
      const user = userEvent.setup();
      const acceptButton = screen.getByRole("button", {
        name: /accept invitation/i,
      });

      await user.click(acceptButton);

      await waitFor(() => {
        expect(vi.mocked(acceptInvite)).toHaveBeenCalledWith(
          "test-token",
          "test@example.com",
        );
      });
    });

    it("shows spinner and disabled button while accepting", async () => {
      let resolvePromise!: (value: { workspaceId: string }) => void;
      vi.mocked(acceptInvite).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      const user = userEvent.setup();
      const acceptButton = screen.getByRole("button", {
        name: /accept invitation/i,
      });

      await user.click(acceptButton);

      expect(acceptButton).toBeDisabled();
      expect(acceptButton).toHaveTextContent(/accepting/i);

      resolvePromise({ workspaceId: "ws-1" });

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /accept invitation/i }),
        ).not.toBeDisabled();
      });
    });

    it("navigates to the workspace on success", async () => {
      vi.mocked(acceptInvite).mockResolvedValueOnce({
        workspaceId: "ws-1",
      });

      renderPage();
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /accept invitation/i }),
      );

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith("/workspaces/ws-1");
      });
    });

    it("shows a success toast on accept", async () => {
      vi.mocked(acceptInvite).mockResolvedValueOnce({
        workspaceId: "ws-1",
      });

      renderPage();
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /accept invitation/i }),
      );

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          "Invitation accepted! Welcome to the workspace.",
        );
      });
    });
  });

  describe("error handling", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { email: "test@example.com" },
        isAuthenticated: true,
        isLoading: false,
      });
    });

    it("shows invalid link message on 404", async () => {
      vi.mocked(acceptInvite).mockRejectedValueOnce(
        new ApiError("Not found", 404, null),
      );

      renderPage();
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /accept invitation/i }),
      );

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "This invitation link is invalid or has expired.",
        );
      });
    });

    it("shows invalid link message on 422 (token format validation)", async () => {
      vi.mocked(acceptInvite).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "token", message: "Invalid token length" }],
        }),
      );

      renderPage();
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /accept invitation/i }),
      );

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "This invitation link is invalid or has expired.",
        );
      });
    });

    it("shows email mismatch message on 403", async () => {
      vi.mocked(acceptInvite).mockRejectedValueOnce(
        new ApiError("Forbidden", 403, null),
      );

      renderPage();
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /accept invitation/i }),
      );

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "This invitation was not sent to your email address.",
        );
      });
    });

    it("shows generic error on unexpected error types", async () => {
      vi.mocked(acceptInvite).mockRejectedValueOnce(
        new Error("Something broke"),
      );

      renderPage();
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /accept invitation/i }),
      );

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Something went wrong. Please try again.",
        );
      });
    });
  });
});
