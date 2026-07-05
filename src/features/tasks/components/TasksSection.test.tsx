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

/** Wrap a task array as the new paginated response envelope. */
function enveloped(
  tasks: typeof MOCK_TASK[],
  meta: { page: number; limit: number; totalItems: number; totalPages: number },
) {
  return { items: tasks, meta };
}

interface RenderOptions {
  isOwner?: boolean;
  initialRoute?: string;
}

function renderSection({ isOwner = false, initialRoute = "/" }: RenderOptions = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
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
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([], { page: 1, limit: 20, totalItems: 0, totalPages: 1 }),
      );

      renderSection();

      expect(await screen.findByText("No tasks yet")).toBeInTheDocument();
    });

    it("shows the total task count in the heading", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 47, totalPages: 3 }),
      );

      renderSection();

      await waitFor(() => {
        expect(screen.getByText("(47)")).toBeInTheDocument();
      });
      expect(screen.getByText(/47 tasks in this project/i)).toBeInTheDocument();
    });
  });

  describe("task list rendering", () => {
    it("renders task titles from the API", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped(
          [
            { ...MOCK_TASK, id: "t1", title: "Task A" },
            { ...MOCK_TASK, id: "t2", title: "Task B" },
          ],
          { page: 1, limit: 20, totalItems: 2, totalPages: 1 },
        ),
      );

      renderSection();

      expect(await screen.findByText("Task A")).toBeInTheDocument();
      expect(await screen.findByText("Task B")).toBeInTheDocument();
    });
  });

  describe("owner-only delete", () => {
    it("shows the delete button for owners", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection({ isOwner: true });

      expect(
        await screen.findByTitle("Delete task"),
      ).toBeInTheDocument();
    });

    it("hides the delete button for non-owners", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection({ isOwner: false });

      await screen.findByText("Test task");

      expect(screen.queryByTitle("Delete task")).not.toBeInTheDocument();
    });

    it("opens the delete confirmation dialog when the delete button is clicked", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection({ isOwner: true });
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
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection();

      // shadcn Select renders the placeholder text inside a trigger span
      expect(await screen.findByText("All statuses")).toBeInTheDocument();
      expect(screen.getByText("All priorities")).toBeInTheDocument();
      expect(screen.getByText("Any assignee")).toBeInTheDocument();
    });
  });

  describe("pagination", () => {
    it("hides pagination UI when there is only one page", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection();

      await screen.findByText("Test task");

      expect(screen.queryByRole("button", { name: /previous/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /next/i })).not.toBeInTheDocument();
    });

    it("renders pagination controls when there are multiple pages", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 47, totalPages: 3 }),
      );

      renderSection();

      await screen.findByText("Test task");

      expect(screen.getByText(/Page 1 of 3/i)).toBeInTheDocument();
      expect(screen.getByText(/Showing 1.20 of 47/i)).toBeInTheDocument();
      // Previous disabled on page 1
      expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
    });

    it("updates the URL and refetches when Next is clicked", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 47, totalPages: 3 }),
      );
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped(
          [{ ...MOCK_TASK, id: "t2", title: "Page 2 task" }],
          { page: 2, limit: 20, totalItems: 47, totalPages: 3 },
        ),
      );

      renderSection();
      const user = userEvent.setup();

      await screen.findByText("Test task");

      await user.click(screen.getByRole("button", { name: /next/i }));

      expect(await screen.findByText("Page 2 task")).toBeInTheDocument();
      expect(getTasks).toHaveBeenLastCalledWith(
        "ws-1",
        "proj-1",
        expect.objectContaining({ page: 2, limit: 20 }),
      );
    });

    it("updates the URL and refetches when Previous is clicked", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped(
          [{ ...MOCK_TASK, id: "t2", title: "Page 2 task" }],
          { page: 2, limit: 20, totalItems: 47, totalPages: 3 },
        ),
      );
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 47, totalPages: 3 }),
      );

      renderSection({ initialRoute: "/?page=2" });
      const user = userEvent.setup();

      await screen.findByText("Page 2 task");
      expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled();

      await user.click(screen.getByRole("button", { name: /previous/i }));

      expect(await screen.findByText("Test task")).toBeInTheDocument();
      expect(getTasks).toHaveBeenLastCalledWith(
        "ws-1",
        "proj-1",
        expect.objectContaining({ page: 1, limit: 20 }),
      );
    });

    it("disables Next on the last page", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 3, limit: 20, totalItems: 47, totalPages: 3 }),
      );

      renderSection({ initialRoute: "/?page=3" });

      await screen.findByText("Test task");

      expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled();
      expect(screen.getByText(/Page 3 of 3/i)).toBeInTheDocument();
      expect(screen.getByText(/Showing 41.47 of 47/i)).toBeInTheDocument();
    });

    it("treats an invalid ?page= value as page 1", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection({ initialRoute: "/?page=abc" });

      await screen.findByText("Test task");

      expect(getTasks).toHaveBeenCalledWith(
        "ws-1",
        "proj-1",
        expect.objectContaining({ page: 1 }),
      );
    });

    it("passes page and limit in the API call", async () => {
      vi.mocked(getTasks).mockResolvedValueOnce(
        enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
      );

      renderSection();

      await screen.findByText("Test task");

      expect(getTasks).toHaveBeenCalledWith(
        "ws-1",
        "proj-1",
        expect.objectContaining({ page: 1, limit: 20 }),
      );
    });
  });
});
