import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { LoginForm } from "./LoginForm";
import { login } from "@/features/auth/api/auth.api";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/auth/api/auth.api", () => ({
  login: vi.fn(),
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
      <MemoryRouter initialEntries={["/auth/login"]}>
        <LoginForm />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

/** Finds the submit button by its accessible name "Log in". */
function getSubmitButton() {
  return screen.getByRole("button", { name: /^log in$/i });
}

/** Fills both form fields with valid data and clicks submit. */
async function fillAndSubmitForm() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "test@example.com");
  await user.type(screen.getByLabelText("Password"), "password123");
  await user.click(getSubmitButton());
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("rendering", () => {
    it("renders all form fields", () => {
      renderForm();

      expect(screen.getByLabelText("Email")).toBeInTheDocument();
      expect(screen.getByLabelText("Password")).toBeInTheDocument();
      expect(getSubmitButton()).toBeInTheDocument();
    });

    it("renders the sign up link", () => {
      renderForm();

      expect(
        screen.getByRole("link", { name: /sign up/i }),
      ).toHaveAttribute("href", "/auth/register");
      expect(
        screen.getByText(/don't have an account/i),
      ).toBeInTheDocument();
    });
  });

  describe("client-side validation", () => {
    it("shows validation errors when submitting empty form", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.click(getSubmitButton());

      expect(
        await screen.findByText(/please enter a valid email/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/password is required/i),
      ).toBeInTheDocument();
    });

    it("does not submit with invalid email format", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email"), "not-an-email");
      await user.type(screen.getByLabelText("Password"), "password123");
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(login).not.toHaveBeenCalled();
      });
    });

    it("does not call login when validation fails", async () => {
      renderForm();
      const user = userEvent.setup();

      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(
          screen.getByText(/please enter a valid email/i),
        ).toBeInTheDocument();
      });

      expect(login).not.toHaveBeenCalled();
    });
  });

  describe("accessibility", () => {
    it("password toggle has accessible label", () => {
      renderForm();

      const toggle = screen.getByRole("button", {
        name: /show password/i,
      });
      expect(toggle).toBeInTheDocument();
    });
  });

  describe("mutation wiring", () => {
    it("calls login with form data on valid submit", async () => {
      vi.mocked(login).mockResolvedValueOnce({
        success: true,
        message: "Login successful",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        expect(vi.mocked(login).mock.calls[0][0]).toEqual({
          email: "test@example.com",
          password: "password123",
        });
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
      vi.mocked(login).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderForm();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email"), "test@example.com");
      await user.type(screen.getByLabelText("Password"), "password123");

      const submitButton = getSubmitButton();
      await user.click(submitButton);

      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent(/logging in/i);

      resolvePromise({
        success: true,
        message: "Login successful",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      await waitFor(() => {
        expect(getSubmitButton()).not.toBeDisabled();
      });
    });
  });

  describe("success redirect", () => {
    it("navigates to /dashboard on successful login", async () => {
      vi.mocked(login).mockResolvedValueOnce({
        success: true,
        message: "Login successful",
        data: { id: "1", name: "Test User", email: "test@example.com" },
      });

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
      });
    });

    it("does not navigate if login fails", async () => {
      vi.mocked(login).mockRejectedValueOnce(
        new ApiError("Invalid email or password", 401, null),
      );

      renderForm();
      await fillAndSubmitForm();

      await waitFor(() => {
        expect(
          screen.getByText(/invalid email or password/i),
        ).toBeInTheDocument();
      });

      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("API error handling", () => {
    it("shows error message on 401 (wrong credentials)", async () => {
      vi.mocked(login).mockRejectedValueOnce(
        new ApiError("Invalid email or password", 401, null),
      );

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/invalid email or password/i),
      ).toBeInTheDocument();
    });

    it("shows error message on 429 (rate limited)", async () => {
      vi.mocked(login).mockRejectedValueOnce(
        new ApiError("Too many requests", 429, null),
      );

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/too many attempts/i),
      ).toBeInTheDocument();
    });

    it("sets field-level errors on 422 (validation)", async () => {
      vi.mocked(login).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [
            { path: "email", message: "Email is not registered" },
            { path: "password", message: "Password is too short" },
          ],
        }),
      );

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/email is not registered/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/password is too short/i),
      ).toBeInTheDocument();
    });

    it("shows generic error on unexpected error types", async () => {
      vi.mocked(login).mockRejectedValueOnce(new Error("Network error"));

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/something went wrong/i),
      ).toBeInTheDocument();
    });

    it("clears previous API error on resubmit", async () => {
      vi.mocked(login)
        .mockRejectedValueOnce(
          new ApiError("Invalid email or password", 401, null),
        )
        .mockResolvedValueOnce({
          success: true,
          message: "Login successful",
          data: {
            id: "1",
            name: "Test User",
            email: "test@example.com",
          },
        });

      renderForm();
      await fillAndSubmitForm();

      expect(
        await screen.findByText(/invalid email or password/i),
      ).toBeInTheDocument();

      // Second submit
      const user = userEvent.setup();
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(
          screen.queryByText(/invalid email or password/i),
        ).not.toBeInTheDocument();
      });
    });
  });
});
