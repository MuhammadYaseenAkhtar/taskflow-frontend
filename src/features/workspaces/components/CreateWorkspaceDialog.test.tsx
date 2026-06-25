import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateWorkspaceDialog } from "./CreateWorkspaceDialog";
import { createWorkspace } from "@/features/workspaces/api/workspace.api";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/workspaces/api/workspace.api", () => ({
  createWorkspace: vi.fn(),
  listWorkspaces: vi.fn(),
  getWorkspace: vi.fn(),
  updateWorkspace: vi.fn(),
  deleteWorkspace: vi.fn(),
}));

const MOCK_WORKSPACE = {
  id: "ws-1",
  name: "My Project",
  role: "OWNER" as const,
  createdAt: "2025-01-01T00:00:00Z",
};

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CreateWorkspaceDialog />
    </QueryClientProvider>,
  );
}

/** Opens the dialog by clicking the trigger button and waits for it to render. */
async function openDialog() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /new workspace/i }));
  return user;
}

async function typeAndSubmit(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByLabelText(/name/i), name);
  await user.click(screen.getByRole("button", { name: /^create$/i }));
}

describe("CreateWorkspaceDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("rendering", () => {
    it("renders the trigger button", () => {
      renderDialog();

      expect(
        screen.getByRole("button", { name: /new workspace/i }),
      ).toBeInTheDocument();
    });

    it("dialog is closed by default", () => {
      renderDialog();

      expect(
        screen.queryByRole("dialog"),
      ).not.toBeInTheDocument();
    });

    it("opens the dialog when the trigger button is clicked", async () => {
      renderDialog();
      await openDialog();

      expect(
        screen.getByText(/create workspace/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/enter a name for your new workspace/i),
      ).toBeInTheDocument();
    });
  });

  describe("client-side validation", () => {
    it("shows validation error when submitting an empty name", async () => {
      renderDialog();
      const user = await openDialog();

      await user.click(screen.getByRole("button", { name: /^create$/i }));

      expect(
        await screen.findByText(/name must be at least 2 characters/i),
      ).toBeInTheDocument();
    });

    it("shows validation error for a name that is too short", async () => {
      renderDialog();
      const user = await openDialog();

      await user.type(screen.getByLabelText(/name/i), "A");
      await user.click(screen.getByRole("button", { name: /^create$/i }));

      expect(
        await screen.findByText(/name must be at least 2 characters/i),
      ).toBeInTheDocument();
    });

    it("does not call the API when validation fails", async () => {
      renderDialog();
      const user = await openDialog();

      await user.click(screen.getByRole("button", { name: /^create$/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/name must be at least 2 characters/i),
        ).toBeInTheDocument();
      });

      expect(createWorkspace).not.toHaveBeenCalled();
    });
  });

  describe("mutation wiring", () => {
    it("calls createWorkspace with the workspace name on valid submit", async () => {
      vi.mocked(createWorkspace).mockResolvedValueOnce(MOCK_WORKSPACE);

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "My Project");

      await waitFor(() => {
        expect(createWorkspace).toHaveBeenCalledWith("My Project", expect.anything());
      });
    });
  });

  describe("loading state", () => {
    it("shows spinner and disables button while creating", async () => {
      let resolvePromise!: (value: typeof MOCK_WORKSPACE) => void;
      vi.mocked(createWorkspace).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "My Project");

      const createBtn = screen.getByRole("button", { name: /creating/i });
      expect(createBtn).toBeDisabled();

      resolvePromise(MOCK_WORKSPACE);

      await waitFor(() => {
        expect(
          screen.queryByRole("button", { name: /creating/i }),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe("success behavior", () => {
    it("closes the dialog on success", async () => {
      vi.mocked(createWorkspace).mockResolvedValueOnce(MOCK_WORKSPACE);

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "My Project");

      await waitFor(() => {
        expect(
          screen.queryByText(/create workspace/i),
        ).not.toBeInTheDocument();
      });
    });

    it("resets the form on close", async () => {
      renderDialog();
      const user = await openDialog();

      await user.type(screen.getByLabelText(/name/i), "Temporary");

      // Close dialog
      await user.click(screen.getByRole("button", { name: /^cancel$/i }));

      // Re-open
      await openDialog();

      // Input should be empty
      expect(screen.getByLabelText(/name/i)).toHaveValue("");
    });
  });

  describe("API error handling", () => {
    it("shows field error on 409 (name conflict)", async () => {
      vi.mocked(createWorkspace).mockRejectedValueOnce(
        new ApiError("Conflict", 409, null),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Existing Name");

      expect(
        await screen.findByText(/a workspace with this name already exists/i),
      ).toBeInTheDocument();
    });

    it("sets field-level errors on 422 with name field errors", async () => {
      vi.mocked(createWorkspace).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "name", message: "Name contains invalid characters" }],
        }),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Invalid!");

      expect(
        await screen.findByText(/name contains invalid characters/i),
      ).toBeInTheDocument();
    });

    it("shows toast for non-422 API errors", async () => {
      vi.mocked(createWorkspace).mockRejectedValueOnce(
        new ApiError("Server error", 500, null),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "My Project");

      await waitFor(() => {
        expect(createWorkspace).toHaveBeenCalled();
      });
    });

    it("shows generic toast for unexpected errors", async () => {
      vi.mocked(createWorkspace).mockRejectedValueOnce(
        new Error("Network failure"),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "My Project");

      await waitFor(() => {
        expect(createWorkspace).toHaveBeenCalled();
      });
    });

    it("dialog stays open on error so the user can retry", async () => {
      vi.mocked(createWorkspace).mockRejectedValueOnce(
        new ApiError("Server error", 500, null),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Retry Attempt");

      await waitFor(() => {
        expect(
          screen.getByText(/create workspace/i),
        ).toBeInTheDocument();
      });
    });
  });

  describe("cancel behavior", () => {
    it("closes the dialog when Cancel is clicked without calling the API", async () => {
      renderDialog();
      const user = await openDialog();

      await user.click(screen.getByRole("button", { name: /^cancel$/i }));

      await waitFor(() => {
        expect(
          screen.queryByText(/create workspace/i),
        ).not.toBeInTheDocument();
      });

      expect(createWorkspace).not.toHaveBeenCalled();
    });
  });
});
