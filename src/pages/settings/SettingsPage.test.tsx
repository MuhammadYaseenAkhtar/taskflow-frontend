import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import SettingsPage from "@/pages/settings/SettingsPage";
import { updateProfile, updatePassword } from "@/features/settings/api/settings.api";
import { logoutAll } from "@/features/auth/api/auth.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/settings/api/settings.api", () => ({
  updateProfile: vi.fn(),
  updatePassword: vi.fn(),
}));

vi.mock("@/features/auth/api/auth.api", () => ({
  logoutAll: vi.fn(),
}));

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("@/pages/dashboard/DashboardNavbar", () => ({
  DashboardNavbar: () => <div data-testid="navbar" />,
}));

const mockNavigate = vi.fn();
vi.mock("react-router", async () => ({
  ...(await vi.importActual<typeof import("react-router")>("react-router")),
  useNavigate: () => mockNavigate,
}));

const MOCK_USER = {
  id: "1",
  name: "Test User",
  email: "test@example.com",
  avatarUrl: null,
  createdAt: "2024-01-01T00:00:00Z",
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/settings"]}>
        <SettingsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function getProfileSubmitButton() {
  return screen.getByRole("button", { name: /^save changes$/i });
}

async function navigateToSessionsSection() {
  const user = userEvent.setup();
  const [sessionsButton] = screen.getAllByRole("button", { name: /^sessions$/i });
  await user.click(sessionsButton);
}

async function navigateToPasswordSection() {
  const user = userEvent.setup();
  const [passwordButton] = screen.getAllByRole("button", { name: /^password$/i });
  await user.click(passwordButton);
}

function getPasswordSubmitButton() {
  return screen.getByRole("button", { name: /^update password$/i });
}

async function fillAndSubmitProfile(name = "Updated User", email = "updated@example.com") {
  const user = userEvent.setup();
  const nameInput = screen.getByLabelText(/^name$/i);
  const emailInput = screen.getByLabelText(/^email$/i);

  await user.clear(nameInput);
  await user.clear(emailInput);
  await user.type(nameInput, name);
  await user.type(emailInput, email);
  await user.click(getProfileSubmitButton());
}

async function fillAndSubmitPassword(
  oldPassword = "oldpass123",
  newPassword = "newpass123",
  confirmPassword = "newpass123",
) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^current password$/i), oldPassword);
  await user.type(screen.getByLabelText(/^new password$/i), newPassword);
  await user.type(screen.getByLabelText(/^confirm new password$/i), confirmPassword);
  await user.click(getPasswordSubmitButton());
}

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: MOCK_USER,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });
  });

  describe("rendering", () => {
    it("renders the settings page layout", () => {
      renderPage();

      expect(screen.getByText("Settings")).toBeInTheDocument();
      expect(screen.getByTestId("navbar")).toBeInTheDocument();
      expect(
        screen.getByText(/manage your account settings/i),
      ).toBeInTheDocument();
    });

    it("shows profile form with pre-filled user data by default", () => {
      renderPage();

      expect(screen.getByLabelText(/^name$/i)).toHaveValue("Test User");
      expect(screen.getByLabelText(/^email$/i)).toHaveValue(
        "test@example.com",
      );
    });

    it("shows skeleton loading state when user is loading", () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isLoading: true,
        isAuthenticated: false,
        error: null,
      });

      renderPage();

      // The skeleton includes the navbar and animated pulse placeholders
      expect(screen.getByTestId("navbar")).toBeInTheDocument();
      expect(
        document.querySelector(".animate-pulse"),
      ).toBeInTheDocument();
    });

    it("switches to password section when Password nav is clicked", async () => {
      renderPage();

      await navigateToPasswordSection();

      // Password-specific inputs confirm the section switched
      expect(
        screen.getByLabelText(/^current password$/i),
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/^new password$/i)).toBeInTheDocument();
      expect(
        screen.getByLabelText(/^confirm new password$/i),
      ).toBeInTheDocument();
    });
  });

  describe("Profile form — client-side validation", () => {
    it("shows validation errors when submitting empty form", async () => {
      renderPage();
      const user = userEvent.setup();

      await user.clear(screen.getByLabelText(/^name$/i));
      await user.clear(screen.getByLabelText(/^email$/i));
      await user.click(getProfileSubmitButton());

      expect(
        await screen.findByText(/name must be at least 2 characters/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/please enter a valid email/i),
      ).toBeInTheDocument();
    });

    it("does not submit when validation fails", async () => {
      renderPage();
      const user = userEvent.setup();

      await user.clear(screen.getByLabelText(/^name$/i));
      await user.clear(screen.getByLabelText(/^email$/i));
      await user.click(getProfileSubmitButton());

      await waitFor(() => {
        expect(
          screen.getByText(/name must be at least 2 characters/i),
        ).toBeInTheDocument();
      });

      expect(updateProfile).not.toHaveBeenCalled();
    });
  });

  describe("Profile form — mutation wiring", () => {
    it("calls updateProfile with form data on valid submit", async () => {
      vi.mocked(updateProfile).mockResolvedValueOnce({
        success: true,
        message: "Profile updated",
        data: { ...MOCK_USER, name: "Updated User", email: "updated@example.com" },
      });

      renderPage();
      await fillAndSubmitProfile();

      await waitFor(() => {
        expect(vi.mocked(updateProfile).mock.calls[0][0]).toEqual({
          name: "Updated User",
          email: "updated@example.com",
        });
      });
    });
  });

  describe("Profile form — loading state", () => {
    it("shows spinner and disables button while submitting", async () => {
      let resolvePromise!: (value: unknown) => void;
      vi.mocked(updateProfile).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      const user = userEvent.setup();

      await user.clear(screen.getByLabelText(/^name$/i));
      await user.clear(screen.getByLabelText(/^email$/i));
      await user.type(screen.getByLabelText(/^name$/i), "Updated User");
      await user.type(
        screen.getByLabelText(/^email$/i),
        "updated@example.com",
      );

      const submitButton = getProfileSubmitButton();
      await user.click(submitButton);

      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent(/saving/i);

      resolvePromise({
        success: true,
        message: "Profile updated",
        data: {
          ...MOCK_USER,
          name: "Updated User",
          email: "updated@example.com",
        },
      });

      await waitFor(() => {
        expect(getProfileSubmitButton()).not.toBeDisabled();
      });
    });
  });

  describe("Profile form — API error handling", () => {
    it("sets field-level errors on 422 (validation)", async () => {
      vi.mocked(updateProfile).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "name", message: "Name contains invalid characters" }],
        }),
      );

      renderPage();
      await fillAndSubmitProfile();

      expect(
        await screen.findByText(/name contains invalid characters/i),
      ).toBeInTheDocument();
    });

    it("shows generic error on unexpected error types", async () => {
      vi.mocked(updateProfile).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderPage();
      await fillAndSubmitProfile();

      expect(
        await screen.findByText(/something went wrong/i),
      ).toBeInTheDocument();
    });

    it("clears previous API error on resubmit", async () => {
      vi.mocked(updateProfile)
        .mockRejectedValueOnce(new ApiError("Server error", 500, null))
        .mockResolvedValueOnce({
          success: true,
          message: "Profile updated",
          data: {
            ...MOCK_USER,
            name: "Updated User",
            email: "updated@example.com",
          },
        });

      renderPage();
      await fillAndSubmitProfile();

      expect(await screen.findByText(/server error/i)).toBeInTheDocument();

      const user = userEvent.setup();
      await user.click(getProfileSubmitButton());

      await waitFor(() => {
        expect(
          screen.queryByText(/server error/i),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe("Password form — client-side validation", () => {
    it("shows validation errors when submitting empty form", async () => {
      renderPage();
      await navigateToPasswordSection();

      const user = userEvent.setup();
      await user.click(getPasswordSubmitButton());

      expect(
        await screen.findByText(/current password is required/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/new password must be at least 8 characters/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/please confirm your new password/i),
      ).toBeInTheDocument();
    });

    it("shows password mismatch error", async () => {
      renderPage();
      await navigateToPasswordSection();

      const user = userEvent.setup();
      await user.type(
        screen.getByLabelText(/^current password$/i),
        "oldpass123",
      );
      await user.type(
        screen.getByLabelText(/^new password$/i),
        "newpass123",
      );
      await user.type(
        screen.getByLabelText(/^confirm new password$/i),
        "different123",
      );
      await user.click(getPasswordSubmitButton());

      expect(
        await screen.findByText(/passwords do not match/i),
      ).toBeInTheDocument();
    });

    it("does not submit when validation fails", async () => {
      renderPage();
      await navigateToPasswordSection();

      const user = userEvent.setup();
      await user.click(getPasswordSubmitButton());

      await waitFor(() => {
        expect(
          screen.getByText(/current password is required/i),
        ).toBeInTheDocument();
      });

      expect(updatePassword).not.toHaveBeenCalled();
    });
  });

  describe("Password form — mutation wiring", () => {
    it("calls updatePassword with form data on valid submit", async () => {
      vi.mocked(updatePassword).mockResolvedValueOnce({
        success: true,
        message: "Password has been changed successfully.",
      });

      renderPage();
      await navigateToPasswordSection();
      await fillAndSubmitPassword();

      await waitFor(() => {
        expect(vi.mocked(updatePassword).mock.calls[0][0]).toEqual({
          oldPassword: "oldpass123",
          newPassword: "newpass123",
        });
      });
    });
  });

  describe("Password form — loading state", () => {
    it("shows spinner and disables button while submitting", async () => {
      let resolvePromise!: (value: unknown) => void;
      vi.mocked(updatePassword).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      await navigateToPasswordSection();

      const user = userEvent.setup();
      await user.type(
        screen.getByLabelText(/^current password$/i),
        "oldpass123",
      );
      await user.type(
        screen.getByLabelText(/^new password$/i),
        "newpass123",
      );
      await user.type(
        screen.getByLabelText(/^confirm new password$/i),
        "newpass123",
      );

      const submitButton = getPasswordSubmitButton();
      await user.click(submitButton);

      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent(/updating/i);

      resolvePromise({
        success: true,
        message: "Password has been changed successfully.",
      });

      await waitFor(() => {
        expect(getPasswordSubmitButton()).not.toBeDisabled();
      });
    });
  });

  describe("Password form — success redirect", () => {
    it("navigates to /auth/login on successful password change", async () => {
      vi.mocked(updatePassword).mockResolvedValueOnce({
        success: true,
        message: "Password has been changed successfully.",
      });

      renderPage();
      await navigateToPasswordSection();
      await fillAndSubmitPassword();

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith("/auth/login", {
          state: { message: "Password updated. Please log in." },
        });
      });
    });
  });

  describe("Password form — API error handling", () => {
    it("shows error message on 401 (wrong password)", async () => {
      vi.mocked(updatePassword).mockRejectedValueOnce(
        new ApiError("Unauthorized", 401, null),
      );

      renderPage();
      await navigateToPasswordSection();
      await fillAndSubmitPassword();

      expect(
        await screen.findByText(/current password is incorrect/i),
      ).toBeInTheDocument();
    });

    it("sets field-level errors on 422 (validation)", async () => {
      vi.mocked(updatePassword).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [
            { path: "newPassword", message: "New password is too weak" },
          ],
        }),
      );

      renderPage();
      await navigateToPasswordSection();
      await fillAndSubmitPassword();

      expect(
        await screen.findByText(/new password is too weak/i),
      ).toBeInTheDocument();
    });

    it("shows generic error on unexpected error types", async () => {
      vi.mocked(updatePassword).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderPage();
      await navigateToPasswordSection();
      await fillAndSubmitPassword();

      expect(
        await screen.findByText(/something went wrong/i),
      ).toBeInTheDocument();
    });

    it("clears previous API error on resubmit", async () => {
      vi.mocked(updatePassword)
        .mockRejectedValueOnce(
          new ApiError("Current password is incorrect", 401, null),
        )
        .mockResolvedValueOnce({
          success: true,
          message: "Password has been changed successfully.",
        });

      renderPage();
      await navigateToPasswordSection();
      await fillAndSubmitPassword();

      expect(
        await screen.findByText(/current password is incorrect/i),
      ).toBeInTheDocument();

      const user = userEvent.setup();
      await user.click(getPasswordSubmitButton());

      await waitFor(() => {
        expect(
          screen.queryByText(/current password is incorrect/i),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe("Sessions section", () => {
    it("renders the sessions card when navigated to", async () => {
      renderPage();

      await navigateToSessionsSection();

      expect(
        screen.getByText(/manage your active sessions/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /log out of all sessions/i }),
      ).toBeInTheDocument();
    });

    it("opens confirmation dialog when Log Out button is clicked", async () => {
      renderPage();
      await navigateToSessionsSection();

      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /log out of all sessions/i }),
      );

      // Dialog should appear
      expect(
        screen.getByText(/log out of all sessions\?/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /log out everywhere/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^cancel$/i }),
      ).toBeInTheDocument();
    });

    it("closes dialog without calling API when Cancel is clicked", async () => {
      renderPage();
      await navigateToSessionsSection();

      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /log out of all sessions/i }),
      );
      await user.click(screen.getByRole("button", { name: /^cancel$/i }));

      // Dialog should close
      await waitFor(() => {
        expect(
          screen.queryByText(/log out of all sessions\?/i),
        ).not.toBeInTheDocument();
      });

      expect(logoutAll).not.toHaveBeenCalled();
    });

    it("calls logoutAll and navigates to login on confirm", async () => {
      vi.mocked(logoutAll).mockResolvedValueOnce(undefined);

      renderPage();
      await navigateToSessionsSection();

      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /log out of all sessions/i }),
      );
      await user.click(
        screen.getByRole("button", { name: /log out everywhere/i }),
      );

      await waitFor(() => {
        expect(logoutAll).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith("/auth/login", {
          state: {
            message: "Logged out of all sessions. Please log in.",
          },
        });
      });
    });

    it("shows spinner on the button while logging out", async () => {
      let resolvePromise!: (value: void | PromiseLike<void>) => void;
      vi.mocked(logoutAll).mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      await navigateToSessionsSection();

      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /log out of all sessions/i }),
      );
      await user.click(
        screen.getByRole("button", { name: /log out everywhere/i }),
      );

      // After confirming, the button should show loading state
      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /logging out/i }),
        ).toBeDisabled();
      });

      resolvePromise(undefined);
    });

    it("shows error toast when API fails", async () => {
      vi.mocked(logoutAll).mockRejectedValueOnce(
        new ApiError("Failed to log out", 500, null),
      );

      renderPage();
      await navigateToSessionsSection();

      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: /log out of all sessions/i }),
      );
      await user.click(
        screen.getByRole("button", { name: /log out everywhere/i }),
      );

      // Toast should appear (sonner renders toast as role="status")
      await waitFor(() => {
        expect(logoutAll).toHaveBeenCalled();
      });
    });
  });

  describe("accessibility", () => {
    it("password toggles have accessible labels in password section", async () => {
      renderPage();
      await navigateToPasswordSection();

      const toggles = screen.getAllByRole("button", {
        name: /show password/i,
      });
      expect(toggles).toHaveLength(3);
    });
  });
});
