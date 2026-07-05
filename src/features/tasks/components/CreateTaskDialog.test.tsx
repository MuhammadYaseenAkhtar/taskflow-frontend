import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { createTask } from "@/features/tasks/api/tasks.api";
import { getProjectMembers } from "@/features/projectMembers/api/projectMembers.api";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/tasks/api/tasks.api", () => ({
  createTask: vi.fn(),
}));

vi.mock("@/features/projectMembers/api/projectMembers.api", () => ({
  getProjectMembers: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const MOCK_MEMBERS = [
  { id: "user-1", name: "Alice Chen", email: "alice@example.com", avatarUrl: null },
  { id: "user-2", name: "Bob Martinez", email: "bob@example.com", avatarUrl: null },
];

const MOCK_CREATED_TASK = {
  id: "task-new",
  projectId: "proj-1",
  createdById: "user-1",
  assigneeId: null,
  assignedById: null,
  title: "Test task",
  description: null,
  status: "TODO" as const,
  priority: "MEDIUM" as const,
  dueDate: null,
  completedAt: null,
  cancelledAt: null,
  createdAt: "2025-01-15T10:00:00.000Z",
  updatedAt: "2025-01-15T10:00:00.000Z",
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
      <CreateTaskDialog workspaceId="ws-1" projectId="proj-1" />
    </QueryClientProvider>,
  );
}

describe("CreateTaskDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getProjectMembers).mockResolvedValue(MOCK_MEMBERS);
  });

  describe("rendering", () => {
    it("renders the trigger button", () => {
      renderDialog();

      expect(
        screen.getByRole("button", { name: /add task/i }),
      ).toBeInTheDocument();
    });

    it("dialog is closed by default", () => {
      renderDialog();

      expect(
        screen.queryByText("Create task"),
      ).not.toBeInTheDocument();
    });

    it("opens the dialog when the trigger button is clicked", async () => {
      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));

      expect(screen.getByText("Create task")).toBeInTheDocument();
      expect(
        screen.getByText("Add a new task to this project."),
      ).toBeInTheDocument();
    });
  });

  describe("client-side validation", () => {
    it("shows validation error when submitting an empty title", async () => {
      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));

      const createButton = screen.getByRole("button", { name: /create/i });
      await user.click(createButton);

      expect(
        await screen.findByText(/title must be at least 2 characters/i),
      ).toBeInTheDocument();
    });

    it("does not call the API when validation fails", async () => {
      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));

      const createButton = screen.getByRole("button", { name: /create/i });
      await user.click(createButton);

      expect(createTask).not.toHaveBeenCalled();
    });
  });

  describe("mutation wiring", () => {
    it("calls createTask with workspaceId, projectId, and title on valid submit", async () => {
      vi.mocked(createTask).mockResolvedValueOnce(MOCK_CREATED_TASK);

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));

      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(createTask).toHaveBeenCalledWith("ws-1", "proj-1", {
          title: "Test task",
          priority: "MEDIUM",
        });
      });
    });

    it("calls createTask with name and description when provided", async () => {
      vi.mocked(createTask).mockResolvedValueOnce(MOCK_CREATED_TASK);

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));

      await user.type(screen.getByLabelText(/title/i), "Test task");
      await user.type(
        screen.getByLabelText(/description/i),
        "A detailed description",
      );

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(createTask).toHaveBeenCalledWith("ws-1", "proj-1", {
          title: "Test task",
          description: "A detailed description",
          priority: "MEDIUM",
        });
      });
    });
  });

  describe("loading state", () => {
    it("shows spinner and disables button while creating", async () => {
      vi.mocked(createTask).mockImplementationOnce(
        () => new Promise(() => {}),
      );

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      const createButton = screen.getByRole("button", { name: /create/i });
      await user.click(createButton);

      expect(await screen.findByText(/creating/i)).toBeInTheDocument();
      expect(createButton).toBeDisabled();
    });
  });

  describe("success behavior", () => {
    it("closes the dialog on success", async () => {
      vi.mocked(createTask).mockResolvedValueOnce(MOCK_CREATED_TASK);

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(screen.queryByText("Create task")).not.toBeInTheDocument();
      });
    });

    it("shows a success toast", async () => {
      vi.mocked(createTask).mockResolvedValueOnce(MOCK_CREATED_TASK);

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Task created!");
      });
    });

    it("resets the form on close", async () => {
      vi.mocked(createTask).mockResolvedValueOnce(MOCK_CREATED_TASK);

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(screen.queryByText("Create task")).not.toBeInTheDocument();
      });

      // Reopen — the title input should be empty
      await user.click(screen.getByRole("button", { name: /add task/i }));

      const titleInput = screen.getByLabelText(/title/i);
      expect(titleInput).toHaveValue("");
    });
  });

  describe("API error handling", () => {
    it("sets field-level error on 422 with title field errors", async () => {
      vi.mocked(createTask).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "title", message: "Title is too short" }],
        }),
      );

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      expect(await screen.findByText("Title is too short")).toBeInTheDocument();
    });

    it("shows toast for non-422 API errors", async () => {
      vi.mocked(createTask).mockRejectedValueOnce(
        new ApiError("Forbidden", 403, null),
      );

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Forbidden");
      });
    });

    it("shows generic toast for unexpected errors", async () => {
      vi.mocked(createTask).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderDialog();
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: /add task/i }));
      await user.type(screen.getByLabelText(/title/i), "Test task");

      await user.click(screen.getByRole("button", { name: /create/i }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Something went wrong. Please try again.",
        );
      });
    });
  });
});
