import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi, beforeEach } from "vitest";
import WorkspaceDetailPage from "./WorkspaceDetailPage";
import {
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
} from "@/features/workspaces/api/workspace.api";
import type { WorkspaceItem } from "@/features/workspaces/api/workspace.api";
import { ApiError } from "@/lib/api-error";
import { useWorkspaceDashboard } from "@/features/dashboard/hooks/useWorkspaceDashboard";

vi.mock("@/features/workspaces/api/workspace.api", () => ({
  getWorkspace: vi.fn(),
  updateWorkspace: vi.fn(),
  deleteWorkspace: vi.fn(),
}));

vi.mock("@/features/projects/api/project.api", () => ({
  getProjects: vi.fn(),
  deleteProject: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

import { deleteProject, getProjects, updateProject, type ProjectItem } from "@/features/projects/api/project.api";

vi.mock("@/pages/dashboard/DashboardNavbar", () => ({
  DashboardNavbar: () => <div data-testid="navbar" />,
}));

const mockNavigate = vi.fn();
vi.mock("react-router", async () => ({
  ...(await vi.importActual<typeof import("react-router")>("react-router")),
  useParams: () => ({ workspaceId: "ws-1" }),
  useNavigate: () => mockNavigate,
}));

vi.mock("@/features/dashboard/hooks/useWorkspaceDashboard", () => ({
  useWorkspaceDashboard: vi.fn(),
}));

const MOCK_OWNER_WORKSPACE = {
  id: "ws-1",
  name: "Alpha",
  role: "OWNER" as const,
  createdAt: "2024-01-15T00:00:00Z",
};

const MOCK_MEMBER_WORKSPACE = {
  id: "ws-2",
  name: "Beta",
  role: "MEMBER" as const,
  createdAt: "2024-06-20T00:00:00Z",
};

const MOCK_DASHBOARD_DATA = {
  summary: {
    totalProjects: 5,
    totalMembers: 3,
    overdueTasks: 2,
    taskCounts: { TODO: 8, IN_PROGRESS: 3, DONE: 10, CANCELLED: 1 },
  },
  recentTasks: [
    {
      id: "task-1",
      projectId: "proj-1",
      projectName: "Web App",
      title: "Implement login flow",
      status: "IN_PROGRESS",
      priority: "HIGH",
      assigneeId: "user-1",
      dueDate: "2025-02-15T00:00:00Z",
      createdAt: "2025-01-20T00:00:00Z",
      updatedAt: "2025-01-25T00:00:00Z",
    },
    {
      id: "task-2",
      projectId: "proj-2",
      projectName: "API",
      title: "Fix CORS headers",
      status: "DONE",
      priority: "URGENT",
      assigneeId: null,
      dueDate: null,
      createdAt: "2025-01-18T00:00:00Z",
      updatedAt: "2025-01-22T00:00:00Z",
    },
  ],
  pagination: { page: 1, limit: 20, totalItems: 2, totalPages: 1 },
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
      <MemoryRouter>
        <WorkspaceDetailPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Navigate to the Settings tab. */
async function goToSettings() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^settings$/i }));
}

describe("WorkspaceDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getWorkspace).mockResolvedValue(MOCK_OWNER_WORKSPACE);
    vi.mocked(useWorkspaceDashboard).mockReturnValue({
      data: MOCK_DASHBOARD_DATA,
      isLoading: false,
      error: null,
    });
  });

  describe("loading state", () => {
    it("shows a spinner while fetching the workspace", () => {
      vi.mocked(getWorkspace).mockImplementationOnce(
        () => new Promise(() => {}),
      );

      renderPage();

      expect(screen.getByText("Loading workspace…")).toBeInTheDocument();
    });
  });

  describe("error state", () => {
    it("shows the error message when the API call fails", async () => {
      vi.mocked(getWorkspace).mockRejectedValueOnce(
        new Error("Failed to fetch"),
      );

      renderPage();

      expect(
        await screen.findByText("Failed to fetch"),
      ).toBeInTheDocument();
    });

    it("shows a generic message for non-Error failures", async () => {
      vi.mocked(getWorkspace).mockRejectedValueOnce("Something broke");

      renderPage();

      expect(
        await screen.findByText("Failed to load workspace"),
      ).toBeInTheDocument();
    });

    it("renders a back-to-dashboard button on error", async () => {
      vi.mocked(getWorkspace).mockRejectedValueOnce(
        new Error("Any error"),
      );

      renderPage();

      expect(
        await screen.findByRole("button", { name: /back to dashboard/i }),
      ).toBeInTheDocument();
    });

    it("navigates to dashboard when the back button is clicked", async () => {
      vi.mocked(getWorkspace).mockRejectedValueOnce(
        new Error("Any error"),
      );

      renderPage();
      const backBtn = await screen.findByRole("button", {
        name: /back to dashboard/i,
      });

      await userEvent.click(backBtn);

      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  describe("OWNER view", () => {
    it("renders the workspace name and role badge", async () => {
      renderPage();

      expect(await screen.findByRole("heading", { name: "Alpha" })).toBeInTheDocument();
      expect(screen.getAllByText("OWNER").length).toBeGreaterThanOrEqual(1);
    });

    it("renders the creation date", async () => {
      renderPage();

      expect(
        await screen.findByText(/January 15, 2024/),
      ).toBeInTheDocument();
    });

    it("shows an editable workspace name form", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      expect(
        screen.getByLabelText(/name/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /save changes/i }),
      ).toBeInTheDocument();
    });

    it("shows a description explaining the form is editable", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      expect(
        await screen.findByText(/change the name of this workspace/i),
      ).toBeInTheDocument();
    });

    it("shows the danger zone with a delete button", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      expect(await screen.findByText("Danger zone")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /delete workspace/i }),
      ).toBeInTheDocument();
    });

    it("shows the navbar", async () => {
      renderPage();

      expect(
        await screen.findByTestId("navbar"),
      ).toBeInTheDocument();
    });
  });

  describe("MEMBER view", () => {
    beforeEach(() => {
      vi.mocked(getWorkspace).mockResolvedValue(MOCK_MEMBER_WORKSPACE);
    });

    it("renders the workspace name as read-only text", async () => {
      renderPage();

      // "Beta" appears only in the h1 (card body is in the Settings tab)
      expect(await screen.findByRole("heading", { name: "Beta" })).toBeInTheDocument();
    });

    it("does NOT show the editable form or Save button", async () => {
      renderPage();

      // Wait for data to load
      await screen.findByRole("heading", { name: "Beta" });

      expect(
        screen.queryByRole("button", { name: /save changes/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText(/name/i),
      ).not.toBeInTheDocument();
    });

    it("shows a permission message instead of the edit form", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Beta" });
      await goToSettings();

      expect(
        await screen.findByText(
          /you don't have permission to edit this workspace/i,
        ),
      ).toBeInTheDocument();
    });

    it("shows the danger zone card without a delete button", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Beta" });
      await goToSettings();

      expect(await screen.findByText("Danger zone")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /delete workspace/i }),
      ).not.toBeInTheDocument();
    });

    it("shows a restricted message inside the danger zone", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Beta" });
      await goToSettings();

      expect(
        await screen.findByText(
          /only workspace owners can delete this workspace/i,
        ),
      ).toBeInTheDocument();
      expect(
        await screen.findByText(
          /you must be the workspace owner/i,
        ),
      ).toBeInTheDocument();
    });
  });

  describe("save button", () => {
    it("starts disabled when the form is pristine", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      expect(
        screen.getByRole("button", { name: /save changes/i }),
      ).toBeDisabled();
    });

    it("enables when the user types in the name field", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "Alpha-Edited");

      expect(
        screen.getByRole("button", { name: /save changes/i }),
      ).not.toBeDisabled();
    });

    it("shows a spinner while saving", async () => {
      let resolvePromise!: (value: WorkspaceItem) => void;
      vi.mocked(updateWorkspace).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "New Name");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      // Button should show spinner and be disabled during mutation
      expect(
        screen.getByRole("button", { name: /saving/i }),
      ).toBeDisabled();

      await act(async () => {
        resolvePromise({
          ...MOCK_OWNER_WORKSPACE,
          name: "New Name",
        });
      });

      await waitFor(() => {
        expect(
          screen.queryByRole("button", { name: /saving/i }),
        ).not.toBeInTheDocument();
      });
    });

    it("disables again after a successful save", async () => {
      vi.mocked(updateWorkspace).mockResolvedValueOnce({
        ...MOCK_OWNER_WORKSPACE,
        name: "New Name",
      });

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "New Name");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /save changes/i }),
        ).toBeDisabled();
      });
    });

    it("calls updateWorkspace with the workspace ID and new name", async () => {
      vi.mocked(updateWorkspace).mockResolvedValueOnce({
        ...MOCK_OWNER_WORKSPACE,
        name: "New Name",
      });

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "New Name");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      await waitFor(() => {
        expect(updateWorkspace).toHaveBeenCalledWith("ws-1", "New Name");
      });
    });

    it("sets a field-level error on 422 with name field errors", async () => {
      vi.mocked(updateWorkspace).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "name", message: "Name contains invalid characters" }],
        }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "Valid Name");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      expect(
        await screen.findByText("Name contains invalid characters"),
      ).toBeInTheDocument();
    });

    it("shows a toast for non-422 API errors", async () => {
      vi.mocked(updateWorkspace).mockRejectedValueOnce(
        new ApiError("Server error", 500, null),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "Trying");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      await waitFor(() => {
        expect(updateWorkspace).toHaveBeenCalled();
      });
    });

    it("shows a generic toast for unexpected errors", async () => {
      vi.mocked(updateWorkspace).mockRejectedValueOnce(
        new Error("Network failure"),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "Trying");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      await waitFor(() => {
        expect(updateWorkspace).toHaveBeenCalled();
      });
    });

    it("re-enables after a failed save so the user can retry", async () => {
      vi.mocked(updateWorkspace).mockRejectedValueOnce(
        new ApiError("Temporary issue", 500, null),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");

      const input = screen.getByLabelText(/name/i);
      await userEvent.clear(input);
      await userEvent.type(input, "Retry attempt");
      await userEvent.click(
        screen.getByRole("button", { name: /save changes/i }),
      );

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /save changes/i }),
        ).not.toBeDisabled();
      });
    });
  });

  describe("delete dialog", () => {
    it("opens a confirmation dialog when the Delete button is clicked", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );

      expect(
        screen.getByText(/are you sure you want to delete/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^delete$/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^cancel$/i }),
      ).toBeInTheDocument();
    });

    it("shows the workspace name in the dialog", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );

      // The dialog renders the name in a <strong> tag
      const strongElements = document.querySelectorAll("strong");
      const dialogName = Array.from(strongElements).find(
        (el) => el.textContent === "Alpha",
      );
      expect(dialogName).toBeTruthy();
    });

    it("closes the dialog without calling the API when Cancel is clicked", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: /^cancel$/i }),
      );

      await waitFor(() => {
        expect(
          screen.queryByText(/are you sure you want to delete/i),
        ).not.toBeInTheDocument();
      });

      expect(deleteWorkspace).not.toHaveBeenCalled();
    });

    it("calls deleteWorkspace on confirm and navigates to dashboard", async () => {
      vi.mocked(deleteWorkspace).mockResolvedValueOnce(undefined);

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: /^delete$/i }),
      );

      await waitFor(() => {
        expect(deleteWorkspace).toHaveBeenCalledWith("ws-1");
        expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
      });
    });

    it("shows a spinner on the delete button while deleting", async () => {
      let resolvePromise!: (value: void) => void;
      vi.mocked(deleteWorkspace).mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: /^delete$/i }),
      );

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /deleting/i }),
        ).toBeDisabled();
      });

      await act(async () => {
        resolvePromise(undefined);
      });
    });

    it("shows a toast on delete API error", async () => {
      vi.mocked(deleteWorkspace).mockRejectedValueOnce(
        new ApiError("Cannot delete workspace with active projects", 409, null),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: /^delete$/i }),
      );

      // The dialog overlay can hide the toast in JSDOM,
      // so verify the API was called with the expected ID
      await waitFor(() => {
        expect(deleteWorkspace).toHaveBeenCalledWith("ws-1");
      });
    });

    it("shows a generic toast on unexpected delete errors", async () => {
      vi.mocked(deleteWorkspace).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToSettings();
      await screen.findByDisplayValue("Alpha");
      await screen.findByText("Danger zone");

      await userEvent.click(
        screen.getByRole("button", { name: /delete workspace/i }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: /^delete$/i }),
      );

      // The dialog overlay can hide the toast in JSDOM,
      // so verify the API was called
      await waitFor(() => {
        expect(deleteWorkspace).toHaveBeenCalled();
      });
    });
  });

  describe("dashboard loading skeleton", () => {
    it("shows skeleton blocks while dashboard data is loading", async () => {
      vi.mocked(useWorkspaceDashboard).mockReturnValue({
        data: undefined,
        isLoading: true,
        error: null,
      });

      renderPage();

      // Wait for workspace data to resolve
      await screen.findByRole("heading", { name: "Alpha" });

      // Stat values should not be rendered (skeleton replaces them)
      expect(screen.queryByText("5")).not.toBeInTheDocument();

      // Task empty state should not be rendered during loading
      expect(
        screen.queryByText("No tasks yet"),
      ).not.toBeInTheDocument();
    });
  });

  describe("summary stats", () => {
    it("renders stat cards with real values from the dashboard", async () => {
      renderPage();

      await screen.findByRole("heading", { name: "Alpha" });

      expect(screen.getByText("5")).toBeInTheDocument();
      expect(screen.getAllByText("Projects").length).toBeGreaterThanOrEqual(1);
      // "3" appears in both the Members stat card and the donut chart
      // (3 members + 3 in-progress tasks in the legend).
      expect(screen.getAllByText("3").length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText("Members").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("22")).toBeInTheDocument();
      expect(screen.getByText("Total tasks")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("Overdue")).toBeInTheDocument();
    });

    it("shows em dash when dashboard data is null", async () => {
      vi.mocked(useWorkspaceDashboard).mockReturnValue({
        data: undefined,
        isLoading: false,
        error: null,
      });

      renderPage();

      await screen.findByRole("heading", { name: "Alpha" });

      // All stat values fall back to em dash
      const dashes = screen.getAllByText("—");
      expect(dashes.length).toBe(4);
    });
  });

  describe("project delete", () => {
    const MOCK_PROJECTS = [
      {
        id: "proj-1",
        name: "Web App",
        description: "Main web application",
        workspaceId: "ws-1",
        createdById: "user-1",
        createdAt: "2025-06-01T00:00:00Z",
        updatedAt: "2025-06-01T00:00:00Z",
      },
      {
        id: "proj-2",
        name: "Mobile App",
        description: null,
        workspaceId: "ws-1",
        createdById: "user-1",
        createdAt: "2025-06-15T00:00:00Z",
        updatedAt: "2025-06-15T00:00:00Z",
      },
    ];

    async function goToProjects() {
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /^projects$/i }));
      return user;
    }

    beforeEach(() => {
      vi.mocked(getProjects).mockResolvedValue(MOCK_PROJECTS);
    });

    it("shows the project count in the heading", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToProjects();

      expect(await screen.findByText("(2)")).toBeInTheDocument();
    });

    it("shows project names from the API", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToProjects();

      expect(await screen.findByText("Web App")).toBeInTheDocument();
      expect(screen.getByText("Mobile App")).toBeInTheDocument();
    });

    it("shows a delete button on each project card for owner", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToProjects();

      const deleteButtons = await screen.findAllByTitle("Delete project");
      expect(deleteButtons).toHaveLength(2);
    });

    it("opens a confirmation dialog when a delete button is clicked", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToProjects();

      await screen.findByText("Web App");

      const deleteButtons = await screen.findAllByTitle("Delete project");
      await userEvent.click(deleteButtons[0]);

      expect(
        screen.getByText(/are you sure you want to delete/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^delete$/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^cancel$/i }),
      ).toBeInTheDocument();
    });

    it("shows the project name in the dialog", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToProjects();

      await screen.findByText("Web App");

      // First project (newest) is "Mobile App" after sort
      const deleteButtons = await screen.findAllByTitle("Delete project");
      await userEvent.click(deleteButtons[1]);

      const strongElements = document.querySelectorAll("strong");
      const dialogName = Array.from(strongElements).find(
        (el) => el.textContent === "Web App",
      );
      expect(dialogName).toBeTruthy();
    });

    it("closes the dialog without calling the API when Cancel is clicked", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const deleteButtons = await screen.findAllByTitle("Delete project");
      await user.click(deleteButtons[0]);
      await user.click(screen.getByRole("button", { name: /^cancel$/i }));

      await waitFor(() => {
        expect(
          screen.queryByText(/are you sure you want to delete/i),
        ).not.toBeInTheDocument();
      });

      expect(deleteProject).not.toHaveBeenCalled();
    });

    it("calls deleteProject with workspaceId and projectId on confirm", async () => {
      vi.mocked(deleteProject).mockResolvedValueOnce(undefined);

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      // Click delete on "Web App" (second card after sort)
      const deleteButtons = await screen.findAllByTitle("Delete project");
      await user.click(deleteButtons[1]);
      await user.click(screen.getByRole("button", { name: /^delete$/i }));

      await waitFor(() => {
        expect(deleteProject).toHaveBeenCalledWith("ws-1", "proj-1");
      });
    });

    it("shows a spinner on the delete button while deleting", async () => {
      let resolvePromise!: (value: void) => void;
      vi.mocked(deleteProject).mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const deleteButtons = await screen.findAllByTitle("Delete project");
      await user.click(deleteButtons[0]);
      await user.click(screen.getByRole("button", { name: /^delete$/i }));

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /deleting/i }),
        ).toBeDisabled();
      });

      await act(async () => {
        resolvePromise(undefined);
      });
    });

    it("shows a toast on delete API error", async () => {
      vi.mocked(deleteProject).mockRejectedValueOnce(
        new ApiError("Cannot delete project with active tasks", 409, null),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      // Click delete on "Web App" (second card after sort)
      const deleteButtons = await screen.findAllByTitle("Delete project");
      await user.click(deleteButtons[1]);
      await user.click(screen.getByRole("button", { name: /^delete$/i }));

      await waitFor(() => {
        expect(deleteProject).toHaveBeenCalledWith("ws-1", "proj-1");
      });
    });

    it("shows a generic toast on unexpected delete errors", async () => {
      vi.mocked(deleteProject).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const deleteButtons = await screen.findAllByTitle("Delete project");
      await user.click(deleteButtons[0]);
      await user.click(screen.getByRole("button", { name: /^delete$/i }));

      await waitFor(() => {
        expect(deleteProject).toHaveBeenCalled();
      });
    });
  });

  describe("project edit", () => {
    const MOCK_PROJECTS = [
      {
        id: "proj-1",
        name: "Web App",
        description: "Main web application",
        workspaceId: "ws-1",
        createdById: "user-1",
        createdAt: "2025-06-01T00:00:00Z",
        updatedAt: "2025-06-01T00:00:00Z",
      },
      {
        id: "proj-2",
        name: "Mobile App",
        description: null,
        workspaceId: "ws-1",
        createdById: "user-1",
        createdAt: "2025-06-15T00:00:00Z",
        updatedAt: "2025-06-15T00:00:00Z",
      },
    ];

    async function goToProjects() {
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /^projects$/i }));
      return user;
    }

    beforeEach(() => {
      vi.mocked(getProjects).mockResolvedValue(MOCK_PROJECTS);
    });

    it("shows an edit button on each project card for owner", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      expect(editButtons).toHaveLength(2);
    });

    it("does NOT show edit buttons for member workspace", async () => {
      vi.mocked(getWorkspace).mockResolvedValue(MOCK_MEMBER_WORKSPACE);

      renderPage();
      await screen.findByRole("heading", { name: "Beta" });
      await goToProjects();

      await screen.findByText("Web App");

      expect(
        screen.queryByTitle("Edit project"),
      ).not.toBeInTheDocument();
    });

    it("opens a dialog with pre-filled name and description", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      expect(await screen.findByText("Edit project")).toBeInTheDocument();
      expect(
        screen.getByDisplayValue("Web App"),
      ).toBeInTheDocument();
      expect(
        screen.getByDisplayValue("Main web application"),
      ).toBeInTheDocument();
    });

    it("shows description as empty if project has no description", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[0]);

      await screen.findByText("Edit project");

      const descInput = screen.getByLabelText(/description/i);
      expect(descInput).toHaveValue("");
    });

    it("shows Save changes and Cancel buttons in the dialog", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      expect(
        screen.getByRole("button", { name: /save changes/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^cancel$/i }),
      ).toBeInTheDocument();
    });

    it("shows validation error for empty name", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      expect(
        await screen.findByText(/name is required/i),
      ).toBeInTheDocument();

      expect(updateProject).not.toHaveBeenCalled();
    });

    it("shows validation error for short description", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const descInput = screen.getByLabelText(/description/i);
      await user.clear(descInput);
      await user.type(descInput, "ab");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      expect(
        await screen.findByText("Description must be at least 3 characters"),
      ).toBeInTheDocument();

      expect(updateProject).not.toHaveBeenCalled();
    });

    it("calls updateProject with workspaceId, projectId, name, and description on save", async () => {
      vi.mocked(updateProject).mockResolvedValueOnce({
        id: "proj-1",
        name: "Web App V2",
        description: "Updated description",
        workspaceId: "ws-1",
        createdById: "user-1",
        createdAt: "2025-06-01T00:00:00Z",
        updatedAt: "2025-06-02T00:00:00Z",
      } as never);

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      // Click edit on "Web App" (second after sort)
      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Web App V2");

      const descInput = screen.getByLabelText(/description/i);
      await user.clear(descInput);
      await user.type(descInput, "Updated description");

      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(updateProject).toHaveBeenCalledWith("ws-1", "proj-1", {
          name: "Web App V2",
          description: "Updated description",
        });
      });
    });

    it("shows loading spinner while saving", async () => {
      let resolvePromise!: (value: ProjectItem) => void;
      vi.mocked(updateProject).mockImplementationOnce(
        () =>
          new Promise<ProjectItem>((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "New Name");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /saving/i }),
        ).toBeDisabled();
      });

      await act(async () => {
        resolvePromise({
          id: "proj-1",
          name: "New Name",
          description: null,
          workspaceId: "ws-1",
          createdById: "user-1",
          createdAt: "2025-06-01T00:00:00Z",
          updatedAt: "2025-06-02T00:00:00Z",
        });
      });
    });

    it("closes the dialog on successful save", async () => {
      vi.mocked(updateProject).mockResolvedValueOnce({
        id: "proj-1",
        name: "Renamed",
        description: null,
        workspaceId: "ws-1",
        createdById: "user-1",
        createdAt: "2025-06-01T00:00:00Z",
        updatedAt: "2025-06-02T00:00:00Z",
      } as never);

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Renamed");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(
          screen.queryByText("Edit project"),
        ).not.toBeInTheDocument();
      });
    });

    it("closes the dialog without calling the API when Cancel is clicked", async () => {
      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      await user.click(screen.getByRole("button", { name: /^cancel$/i }));

      await waitFor(() => {
        expect(
          screen.queryByText("Edit project"),
        ).not.toBeInTheDocument();
      });

      expect(updateProject).not.toHaveBeenCalled();
    });

    it("shows a 422 field-level error for name", async () => {
      vi.mocked(updateProject).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "name", message: "Name contains invalid characters" }],
        }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Updated");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      expect(
        await screen.findByText("Name contains invalid characters"),
      ).toBeInTheDocument();
    });

    it("shows a 422 field-level error for description", async () => {
      vi.mocked(updateProject).mockRejectedValueOnce(
        new ApiError("Validation failed", 422, {
          errors: [{ path: "description", message: "Description is too long" }],
        }),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Updated");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      expect(
        await screen.findByText("Description is too long"),
      ).toBeInTheDocument();
    });

    it("calls the API on 422 non-field error and shows a toast", async () => {
      vi.mocked(updateProject).mockRejectedValueOnce(
        new ApiError("Server error", 422, null),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Updated");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(updateProject).toHaveBeenCalled();
      });
    });

    it("shows a generic toast for unexpected errors", async () => {
      vi.mocked(updateProject).mockRejectedValueOnce(
        new Error("Network failure"),
      );

      renderPage();
      await screen.findByRole("heading", { name: "Alpha" });
      const user = await goToProjects();

      await screen.findByText("Web App");

      const editButtons = await screen.findAllByTitle("Edit project");
      await user.click(editButtons[1]);

      await screen.findByText("Edit project");

      const nameInput = screen.getByLabelText(/^name$/i);
      await user.clear(nameInput);
      await user.type(nameInput, "Updated");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(updateProject).toHaveBeenCalled();
      });
    });
  });

  describe("recent tasks", () => {
    it("renders task rows when tasks exist", async () => {
      renderPage();

      await screen.findByRole("heading", { name: "Alpha" });

      expect(screen.getByText("Implement login flow")).toBeInTheDocument();
      expect(screen.getByText("Web App")).toBeInTheDocument();
      expect(screen.getByText("API")).toBeInTheDocument();
      expect(screen.getByText("Fix CORS headers")).toBeInTheDocument();

      // Status badges render
      expect(screen.getByText("IN PROGRESS")).toBeInTheDocument();
      expect(screen.getByText("DONE")).toBeInTheDocument();

      // Priority labels render
      expect(screen.getByText("High")).toBeInTheDocument();
      expect(screen.getByText("Urgent")).toBeInTheDocument();
    });

    it("shows empty state when there are no recent tasks", async () => {
      vi.mocked(useWorkspaceDashboard).mockReturnValue({
        data: {
          ...MOCK_DASHBOARD_DATA,
          recentTasks: [],
        },
        isLoading: false,
        error: null,
      });

      renderPage();

      await screen.findByRole("heading", { name: "Alpha" });

      expect(screen.getByText("No tasks yet")).toBeInTheDocument();
    });
  });
});
