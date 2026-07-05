import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { TasksSection } from "./TasksSection";
import { getTasks } from "@/features/tasks/api/tasks.api";
import { getProjectMembers } from "@/features/projectMembers/api/projectMembers.api";

vi.mock("@/features/tasks/api/tasks.api", () => ({
  getTasks: vi.fn(),
  deleteTask: vi.fn(),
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

const mockUseAuth = vi.fn();
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

const MOCK_USER = { id: "user-self", name: "Jane Doe", email: "jane@example.com" };
const MOCK_MEMBERS = [
  { id: "user-self", name: "Jane Doe", email: "jane@example.com", avatarUrl: null },
  { id: "user-1", name: "Alice Chen", email: "alice@example.com", avatarUrl: null },
];

const MOCK_TASK = {
  id: "task-1",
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

function renderSection(isOwner = false) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <TasksSection workspaceId="ws-1" projectId="proj-1" isOwner={isOwner} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("TasksSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({ user: MOCK_USER, isLoading: false, isAuthenticated: true });
    vi.mocked(getProjectMembers).mockResolvedValue(MOCK_MEMBERS);
  });

  describe("loading state", () => {
    it("shows loading skeleton while fetching tasks", () => {
      vi.mocked(getTasks).mockImplementationOnce(() => new Promise(() => {}));

      renderSection();

      expect(screen.getByText(/loading tasks/i)).toBeInTheDocument();
    });
  });

  describe("error state", () => {
    it("shows error message when fetching fails", async () => {
      vi.mocked(getTasks).mockRejectedValueOnce(new Error("Failed to load"));

      renderSection();

      expect(
        await screen.findByText("Failed to load tasks"),
      ).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows 'No tasks yet' when there are no tasks", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([]);

      renderSection();

      expect(await screen.findByText("No tasks yet")).toBeInTheDocument();
    });

    it("shows task count heading when tasks exist", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([MOCK_TASK]);

      renderSection();

      await waitFor(() => {
        expect(screen.getByText(/1 task/)).toBeInTheDocument();
      });
    });
  });

  describe("task list rendering", () => {
    it("renders task titles from the API", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([
        { ...MOCK_TASK, id: "t1", title: "Task A" },
        { ...MOCK_TASK, id: "t2", title: "Task B" },
      ]);

      renderSection();

      expect(await screen.findByText("Task A")).toBeInTheDocument();
      expect(await screen.findByText("Task B")).toBeInTheDocument();
    });

    it("shows the task count in the heading", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([
        { ...MOCK_TASK, id: "t1" },
        { ...MOCK_TASK, id: "t2" },
      ]);

      renderSection();

      expect(await screen.findByText(/2 tasks/)).toBeInTheDocument();
    });
  });

  describe("owner-only delete", () => {
    it("shows the delete button for owners", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([MOCK_TASK]);

      renderSection(true);

      expect(
        await screen.findByTitle("Delete task"),
      ).toBeInTheDocument();
    });

    it("hides the delete button for non-owners", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([MOCK_TASK]);

      renderSection(false);

      await screen.findByText("Test task");

      expect(screen.queryByTitle("Delete task")).not.toBeInTheDocument();
    });

    it("opens the delete confirmation dialog when the delete button is clicked", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([MOCK_TASK]);

      renderSection(true);
      const user = userEvent.setup();

      const deleteButton = await screen.findByTitle("Delete task");
      await user.click(deleteButton);

      expect(
        screen.getByText(/are you sure you want to delete this task/i),
      ).toBeInTheDocument();
    });
  });

  describe("filter bar", () => {
    it("renders select triggers in list state", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce([MOCK_TASK]);

      renderSection();

      // shadcn Select renders the placeholder text inside a trigger span
      expect(await screen.findByText("All statuses")).toBeInTheDocument();
      expect(screen.getByText("All priorities")).toBeInTheDocument();
      expect(screen.getByText("Any assignee")).toBeInTheDocument();
    });
  });
});
