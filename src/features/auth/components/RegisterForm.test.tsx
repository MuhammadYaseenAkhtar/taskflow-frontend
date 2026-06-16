import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterForm } from "./RegisterForm";
import { register } from "@/features/auth/api/auth.api";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/auth/api/auth.api", () => ({
  register: vi.fn(),
}));

const mockNavigate = vi.fn();
vi.mock("react-router", async () => ({
  ...(await vi.importActual<typeof import("react-router")>("react-router")),
  useNavigate: () => mockNavigate,
}));

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/auth/register"]}>
        <RegisterForm />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

/** Finds the submit button by its accessible name "Create account". */
function getSubmitButton() {
  return screen.getByRole("button", { name: /^create account/i });
}

/** Fills all four form fields with valid data and clicks submit. */
async function fillAndSubmitForm() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/full name/i), "Test User");
  await user.type(screen.getByLabelText(/email/i), "test@example.com");
  await user.type(screen.getByLabelText(/^password$/i), "password123");
  await user.type(screen.getByLabelText(/confirm password/i), "password123");
  await user.click(getSubmitButton());
}

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("rendering", () => {
    it("renders all form fields", () => {
      renderForm();

      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
      expect(getSubmitButton()).toBeInTheDocument();
    });

    it("renders the login link", () => {
      renderForm();

      expect(
        screen.getByRole("link", { name: /log in/i }),
      ).toHaveAttribute("href", "/auth/login");
      expect(
        screen.getByText(/already have an account/i),
      ).toBeInTheDocument();
    });
  });

  describe("client-side validation", () => {
    it("shows validation errors when submitting empty form", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.click(getSubmitButton());

      expect(
        await screen.findByText(/name must be at least 2 characters/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/please enter a valid email/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/password must be at least 8 characters/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/please confirm your password/i),
      ).toBeInTheDocument();
    });

    it("shows password mismatch error", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText(/full name/i), "Test User");
      await user.type(screen.getByLabelText(/email/i), "test@example.com");
      await user.type(
        screen.getByLabelText(/^password$/i),
        "password123",
      );
      await user.type(
        screen.getByLabelText(/confirm password/i),
        "different",
      );

      await user.click(getSubmitButton());

      expect(
        await screen.findByText(/passwords do not match/i),
      ).toBeInTheDocument();
    });

    it("does not submit with invalid email format", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText(/full name/i), "Test User");
      await user.type(
        screen.getByLabelText(/email/i),
        "not-an-email",
      );
      await user.type(
        screen.getByLabelText(/^password$/i),
        "password123",
      );
      await user.type(
        screen.getByLabelText(/confirm password/i),
        "password123",
      );

      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(register).not.toHaveBeenCalled();
      });
    });

    it("does not call register when validation fails", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(
          screen.getByText(/name must be at least 2 characters/i),
        ).toBeInTheDocument();
      });

      expect(register).not.toHaveBeenCalled();
    });
  });

  describe("accessibility", () => {
    it("both password toggles have accessible labels", () => {
      renderForm();

      const toggles = screen.getAllByRole("button", {
        name: /show password/i,
      });
      expect(toggles).toHaveLength(2);
    });
  });

  describe("mutation wiring", () => {
    it("calls register with form data on valid submit", async () => {
      vi.mocked(register).mockResolvedValueOnce({
        success: true,
        message: "User registered successfully",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        expect(vi.mocked(register).mock.calls[0][0]).toEqual({
          name: "Test User",
          email: "test@example.com",
          password: "password123",
        });
      });
    });

    it("does not send confirmPassword to the API", async () => {
      vi.mocked(register).mockResolvedValueOnce({
        success: true,
        message: "User registered successfully",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        const callArg = vi.mocked(register).mock.calls[0][0];
        expect(callArg).not.toHaveProperty("confirmPassword");
      });
    });
  });

  describe("loading state", () => {
    it("shows spinner and disables button while submitting", async () => {
      let resolvePromise!: (
        value: {
          success: boolean;
          message: string;
          data: { id: string; name: string; email: string };
        },
      ) => void;
      vi.mocked(register).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderForm();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText(/full name/i), "Test User");
      await user.type(screen.getByLabelText(/email/i), "test@example.com");
      await user.type(
        screen.getByLabelText(/^password$/i),
        "password123",
      );
      await user.type(
        screen.getByLabelText(/confirm password/i),
        "password123",
      );

      // Find the submit button before clicking, so we can check its loading state
      const submitButton = getSubmitButton();
      await user.click(submitButton);

      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent(/creating account/i);

      resolvePromise({
        success: true,
        message: "User registered successfully",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      await waitFor(() => {
        expect(getSubmitButton()).not.toBeDisabled();
      });
    });
  });

  describe("success redirect", () => {
    it("navigates to /auth/login on successful registration", async () => {
      vi.mocked(register).mockResolvedValueOnce({
        success: true,
        message: "User registered successfully",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith("/auth/login", {
          state: { message: "Account created. Please log in." },
        });
      });
    });

    it("does not navigate if registration fails", async () => {
      vi.mocked(register).mockRejectedValueOnce(
        new ApiError("An account with this email already exists", 409, null),
      );

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        expect(
          screen.getByText(/an account with this email already exists/i),
        ).toBeInTheDocument();
      });

      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("API error handling", () => {
    it("shows error message on 409 (duplicate email)", async () => {
      vi.mocked(register).mockRejectedValueOnce(
        new ApiError("An account with this email already exists", 409, null),
      );

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(
          /an account with this email already exists/i,
        ),
      ).toBeInTheDocument();
    });

    it("shows error message on 429 (rate limited)", async () => {
      vi.mocked(register).mockRejectedValueOnce(
        new ApiError("Too many requests", 429, null),
      );

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/too many attempts/i),
      ).toBeInTheDocument();
    });

    it("sets field-level errors on 422 (validation)", async () => {
      vi.mocked(register).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [
            { path: "name", message: "Name is too short" },
            { path: "email", message: "Email already taken" },
          ],
        }),
      );

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/name is too short/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/email already taken/i)).toBeInTheDocument();
    });

    it("shows generic error on unexpected error types", async () => {
      vi.mocked(register).mockRejectedValueOnce(new Error("Network error"));

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/something went wrong/i),
      ).toBeInTheDocument();
    });

    it("clears previous API error on resubmit", async () => {
      vi.mocked(register)
        .mockRejectedValueOnce(
          new ApiError("An account with this email already exists", 409, null),
        )
        .mockResolvedValueOnce({
          success: true,
          message: "User registered successfully",
          data: {
            id: "1",
            name: "Test User",
            email: "test@example.com",
          },
        });

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(
          /an account with this email already exists/i,
        ),
      ).toBeInTheDocument();

      // Second submit: click the re-enabled button without re-filling fields
      const user = userEvent.setup();
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(
          screen.queryByText(
            /an account with this email already exists/i,
          ),
        ).not.toBeInTheDocument();
      });
    });
  });
});
