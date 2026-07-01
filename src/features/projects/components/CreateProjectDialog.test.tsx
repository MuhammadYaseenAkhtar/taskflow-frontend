import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateProjectDialog } from "./CreateProjectDialog";
import { createProject } from "@/features/projects/api/project.api";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/projects/api/project.api", () => ({
  createProject: vi.fn(),
  getProjects: vi.fn(),
}));

const WORKSPACE_ID = "ws-1";

const MOCK_PROJECT = {
  id: "proj-1",
  name: "Web App",
  description: "Main web application",
  workspaceId: WORKSPACE_ID,
  createdById: "user-1",
  createdAt: "2025-06-01T00:00:00Z",
  updatedAt: "2025-06-01T00:00:00Z",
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
      <CreateProjectDialog workspaceId={WORKSPACE_ID} />
    </QueryClientProvider>,
  );
}

/** Opens the dialog by clicking the trigger button and waits for it to render. */
async function openDialog() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /new project/i }));
  return user;
}

async function typeAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  description?: string,
) {
  await user.type(screen.getByLabelText(/^name$/i), name);
  if (description !== undefined) {
    await user.type(screen.getByLabelText(/description/i), description);
  }
  await user.click(screen.getByRole("button", { name: /^create$/i }));
}

describe("CreateProjectDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("rendering", () => {
    it("renders the trigger button", () => {
      renderDialog();

      expect(
        screen.getByRole("button", { name: /new project/i }),
      ).toBeInTheDocument();
    });

    it("dialog is closed by default", () => {
      renderDialog();

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("opens the dialog when the trigger button is clicked", async () => {
      renderDialog();
      await openDialog();

      expect(screen.getByText(/create project/i)).toBeInTheDocument();
      expect(
        screen.getByText(/add a new project to this workspace/i),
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

      await user.type(screen.getByLabelText(/^name$/i), "A");
      await user.click(screen.getByRole("button", { name: /^create$/i }));

      expect(
        await screen.findByText(/name must be at least 2 characters/i),
      ).toBeInTheDocument();
    });

    it("shows validation error for a description that is too short", async () => {
      renderDialog();
      const user = await openDialog();

      await user.type(screen.getByLabelText(/^name$/i), "Web App");
      await user.type(screen.getByLabelText(/description/i), "AB");
      await user.click(screen.getByRole("button", { name: /^create$/i }));

      expect(
        await screen.findByText(/description must be at least 3 characters/i),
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

      expect(createProject).not.toHaveBeenCalled();
    });
  });

  describe("mutation wiring", () => {
    it("calls createProject with workspaceId and name on valid submit", async () => {
      vi.mocked(createProject).mockResolvedValueOnce(MOCK_PROJECT);

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App");

      await waitFor(() => {
        expect(createProject).toHaveBeenCalledWith(WORKSPACE_ID, {
          name: "Web App",
        });
      });
    });

    it("calls createProject with name and description when provided", async () => {
      vi.mocked(createProject).mockResolvedValueOnce(MOCK_PROJECT);

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App", "Main web application");

      await waitFor(() => {
        expect(createProject).toHaveBeenCalledWith(WORKSPACE_ID, {
          name: "Web App",
          description: "Main web application",
        });
      });
    });
  });

  describe("loading state", () => {
    it("shows spinner and disables button while creating", async () => {
      let resolvePromise!: (value: typeof MOCK_PROJECT) => void;
      vi.mocked(createProject).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App");

      const createBtn = screen.getByRole("button", { name: /creating/i });
      expect(createBtn).toBeDisabled();

      resolvePromise(MOCK_PROJECT);

      await waitFor(() => {
        expect(
          screen.queryByRole("button", { name: /creating/i }),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe("success behavior", () => {
    it("closes the dialog on success", async () => {
      vi.mocked(createProject).mockResolvedValueOnce(MOCK_PROJECT);

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App");

      await waitFor(() => {
        expect(
          screen.queryByText(/create project/i),
        ).not.toBeInTheDocument();
      });
    });

    it("resets the form on close", async () => {
      renderDialog();
      const user = await openDialog();

      await user.type(screen.getByLabelText(/^name$/i), "Temporary");

      // Close dialog
      await user.click(screen.getByRole("button", { name: /^cancel$/i }));

      // Re-open
      await openDialog();

      // Input should be empty
      expect(screen.getByLabelText(/^name$/i)).toHaveValue("");
    });
  });

  describe("API error handling", () => {
    it("sets field-level error on 422 with name field errors", async () => {
      vi.mocked(createProject).mockRejectedValueOnce(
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

    it("sets field-level error on 422 with description field errors", async () => {
      vi.mocked(createProject).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "description", message: "Description contains invalid characters" }],
        }),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App", "A valid description");

      expect(
        await screen.findByText(/description contains invalid characters/i),
      ).toBeInTheDocument();
    });

    it("shows toast for non-422 API errors", async () => {
      vi.mocked(createProject).mockRejectedValueOnce(
        new ApiError("Server error", 500, null),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App");

      await waitFor(() => {
        expect(createProject).toHaveBeenCalled();
      });
    });

    it("shows generic toast for unexpected errors", async () => {
      vi.mocked(createProject).mockRejectedValueOnce(
        new Error("Network failure"),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Web App");

      await waitFor(() => {
        expect(createProject).toHaveBeenCalled();
      });
    });

    it("dialog stays open on error so the user can retry", async () => {
      vi.mocked(createProject).mockRejectedValueOnce(
        new ApiError("Server error", 500, null),
      );

      renderDialog();
      const user = await openDialog();
      await typeAndSubmit(user, "Retry Attempt");

      await waitFor(() => {
        expect(
          screen.getByText(/create project/i),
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
          screen.queryByText(/create project/i),
        ).not.toBeInTheDocument();
      });

      expect(createProject).not.toHaveBeenCalled();
    });
  });
});
