import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { listWorkspaces } from "@/features/workspaces/api/workspace.api";

vi.mock("@/features/workspaces/api/workspace.api", () => ({
  createWorkspace: vi.fn(),
  listWorkspaces: vi.fn(),
  getWorkspace: vi.fn(),
  updateWorkspace: vi.fn(),
  deleteWorkspace: vi.fn(),
}));

const MOCK_WORKSPACES = [
  { id: "ws-1", name: "Alpha", role: "OWNER" as const, createdAt: "2024-01-01T00:00:00Z" },
  { id: "ws-2", name: "Beta", role: "MEMBER" as const, createdAt: "2024-06-01T00:00:00Z" },
];

function renderSwitcher(activeId: string | null = null) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const onWorkspaceChange = vi.fn();
  const result = render(
    <QueryClientProvider client={queryClient}>
      <WorkspaceSwitcher
        activeId={activeId}
        onWorkspaceChange={onWorkspaceChange}
      />
    </QueryClientProvider>,
  );
  return { onWorkspaceChange, ...result };
}

/** Opens the dropdown by clicking the trigger button and waits for options. */
async function openDropdown() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /alpha|beta|no workspace/i }));
  return user;
}

describe("WorkspaceSwitcher", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listWorkspaces).mockResolvedValue(MOCK_WORKSPACES);
  });

  describe("trigger button", () => {
    it('shows "No workspace" when no workspace is selected', async () => {
      renderSwitcher(null);
      await waitFor(() => {
        // Loading completes, then the button text should update
        expect(
          screen.getByRole("button", { name: /no workspace/i }),
        ).toBeInTheDocument();
      });
    });

    it("shows the active workspace name when one is selected", async () => {
      renderSwitcher("ws-1");
      expect(
        await screen.findByRole("button", { name: /alpha/i }),
      ).toBeInTheDocument();
    });

    it("shows Chevron icon inside the trigger", async () => {
      renderSwitcher("ws-1");
      const button = await screen.findByRole("button", { name: /alpha/i });
      expect(button.querySelector("svg")).toBeInTheDocument();
    });
  });

  describe("loading state", () => {
    it("shows a loading indicator while fetching workspaces", async () => {
      vi.mocked(listWorkspaces).mockImplementationOnce(
        () => new Promise(() => {}),
      );

      renderSwitcher(null);

      // Open the dropdown to reveal the loading spinner inside
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /no workspace/i }));

      expect(screen.getByText(/loading/i)).toBeInTheDocument();
    });
  });

  describe("workspace list", () => {
    it("renders a list of accessible workspaces in the dropdown", async () => {
      renderSwitcher(null);
      await openDropdown();

      expect(screen.getByText("Alpha")).toBeInTheDocument();
      expect(screen.getByText("Beta")).toBeInTheDocument();
    });

    it("shows a Workspaces heading", async () => {
      renderSwitcher(null);
      await openDropdown();

      expect(screen.getByText("Workspaces")).toBeInTheDocument();
    });

    it("shows a checkmark next to the active workspace", async () => {
      renderSwitcher("ws-1");
      await openDropdown();

      // The list-item button (the second "Alpha" element) contains a Check icon (SVG)
      const alphaButtons = screen.getAllByText("Alpha");
      const listItem = alphaButtons[1].closest("button");
      expect(listItem?.querySelector("svg")).toBeInTheDocument();
    });
  });

  describe("workspace selection", () => {
    it("calls onWorkspaceChange when a workspace is clicked", async () => {
      const { onWorkspaceChange } = renderSwitcher(null);
      await openDropdown();

      const user = userEvent.setup();
      await user.click(screen.getByText("Beta"));

      expect(onWorkspaceChange).toHaveBeenCalledWith("ws-2");
    });

    it("closes the dropdown after selecting a workspace", async () => {
      renderSwitcher(null);
      await openDropdown();

      const user = userEvent.setup();
      await user.click(screen.getByText("Beta"));

      await waitFor(() => {
        expect(screen.queryByText("Workspaces")).not.toBeInTheDocument();
      });
    });
  });

  describe("empty state", () => {
    it('shows "No workspaces yet" when the list is empty', async () => {
      vi.mocked(listWorkspaces).mockResolvedValueOnce([]);

      renderSwitcher(null);
      await openDropdown();

      expect(
        screen.getByText(/no workspaces yet/i),
      ).toBeInTheDocument();
    });
  });

  describe("error state", () => {
    it('shows "Failed to load workspaces" when the API call fails', async () => {
      vi.mocked(listWorkspaces).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderSwitcher(null);
      await openDropdown();

      expect(
        await screen.findByText(/failed to load workspaces/i),
      ).toBeInTheDocument();
    });
  });

  describe("new workspace button", () => {
    it("renders the create workspace dialog trigger inside the dropdown", async () => {
      renderSwitcher(null);
      await openDropdown();

      expect(
        screen.getByRole("button", { name: /new workspace/i }),
      ).toBeInTheDocument();
    });
  });
});
