import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ProjectMembersSection } from "./ProjectMembersSection";
import {
  getProjectMembers,
  assignProjectMember,
  removeProjectMember,
} from "@/features/projectMembers/api/projectMembers.api";
import { getMembers } from "@/features/members/api/members.api";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/projectMembers/api/projectMembers.api", () => ({
  getProjectMembers: vi.fn(),
  assignProjectMember: vi.fn(),
  removeProjectMember: vi.fn(),
}));

vi.mock("@/features/members/api/members.api", () => ({
  getMembers: vi.fn(),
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

const CURRENT_USER = {
  id: "user-self",
  name: "Jane Doe",
  email: "jane@example.com",
  avatarUrl: null,
  createdAt: "2025-01-01T00:00:00Z",
};

const WORKSPACE_MEMBERS = [
  { id: "user-self", name: "Jane Doe", email: "jane@example.com", avatarUrl: null, role: "OWNER" as const },
  { id: "user-1", name: "Alice Chen", email: "alice@example.com", avatarUrl: null, role: "MEMBER" as const },
  { id: "user-3", name: "Charlie Wang", email: "charlie@example.com", avatarUrl: null, role: "MEMBER" as const },
];

const PROJECT_MEMBERS = [
  { id: "user-self", name: "Jane Doe", email: "jane@example.com", avatarUrl: null },
  { id: "user-1", name: "Alice Chen", email: "alice@example.com", avatarUrl: null },
];

function renderSection(isOwner = true) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ProjectMembersSection
        workspaceId="ws-1"
        projectId="proj-1"
        isOwner={isOwner}
      />
    </QueryClientProvider>,
  );
}

describe("ProjectMembersSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: CURRENT_USER,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });
    vi.mocked(getProjectMembers).mockResolvedValue(PROJECT_MEMBERS);
    vi.mocked(getMembers).mockResolvedValue(WORKSPACE_MEMBERS);
  });

  describe("loading state", () => {
    it("shows skeleton placeholders while fetching members", () => {
      vi.mocked(getProjectMembers).mockImplementationOnce(
        () => new Promise(() => {}),
      );

      renderSection();

      expect(screen.getAllByText("Members").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Loading members…")).toBeInTheDocument();
    });
  });

  describe("error state", () => {
    it("shows error message when fetching fails", async () => {
      vi.mocked(getProjectMembers).mockRejectedValueOnce(
        new ApiError("Failed to load members", 500, null),
      );

      renderSection(true);

      expect(
        await screen.findByText("Failed to load members"),
      ).toBeInTheDocument();
    });

    it("shows generic error for non-ApiError failures", async () => {
      vi.mocked(getProjectMembers).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderSection(true);

      expect(
        await screen.findByText("Failed to load members"),
      ).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows empty state when there are no members", async () => {
      vi.mocked(getProjectMembers).mockResolvedValueOnce([]);

      renderSection(true);

      expect(
        await screen.findByText("No members yet"),
      ).toBeInTheDocument();
    });

    it("shows the Assign members button in empty state for owners", async () => {
      vi.mocked(getProjectMembers).mockResolvedValueOnce([]);

      renderSection(true);

      expect(
        await screen.findByRole("button", { name: /assign members/i }),
      ).toBeInTheDocument();
    });

    it("does not show the Assign members button in empty state for non-owners", async () => {
      vi.mocked(getProjectMembers).mockResolvedValueOnce([]);

      renderSection(false);

      await screen.findByText("No members yet");

      expect(
        screen.queryByRole("button", { name: /assign members/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe("list state", () => {
    it("renders the member count", async () => {
      renderSection(true);

      expect(
        await screen.findByText(/2 members on this project/i),
      ).toBeInTheDocument();
    });

    it("shows member names and emails", async () => {
      renderSection(true);

      expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
      expect(await screen.findByText("Alice Chen")).toBeInTheDocument();

      expect(screen.getByText("jane@example.com")).toBeInTheDocument();
      expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    });

    it("identifies the current user with (you) label", async () => {
      renderSection(true);

      expect(await screen.findByText("(you)")).toBeInTheDocument();
    });

    it("shows the Assign members button for owners", async () => {
      renderSection(true);

      expect(
        await screen.findByRole("button", { name: /assign members/i }),
      ).toBeInTheDocument();
    });

    it("hides the Assign members button for non-owners", async () => {
      renderSection(false);

      await screen.findByText("Jane Doe");

      expect(
        screen.queryByRole("button", { name: /assign members/i }),
      ).not.toBeInTheDocument();
    });

    it("shows remove buttons on other members but not on self", async () => {
      renderSection(true);

      const removeButtons = await screen.findAllByTitle("Remove member");
      expect(removeButtons).toHaveLength(1);
    });

    it("does not show remove buttons for non-owners", async () => {
      renderSection(false);

      await screen.findByText("Jane Doe");

      expect(
        screen.queryByTitle("Remove member"),
      ).not.toBeInTheDocument();
    });

    it("shows a restricted message for non-owners", async () => {
      renderSection(false);

      expect(
        await screen.findByText(
          /only workspace owners can remove members/i,
        ),
      ).toBeInTheDocument();
    });
  });

  describe("assign dialog", () => {
    it("opens when the Assign members button is clicked", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      expect(
        screen.getByText("Select workspace members to assign to this project."),
      ).toBeInTheDocument();
    });

    it("filters out already-assigned members", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      // Charlie should be available (not assigned)
      expect(await screen.findByText("Charlie Wang")).toBeInTheDocument();

      // Alice and Jane should be filtered out of the dialog
      const dialogRows = screen
        .getAllByRole("button")
        .filter((btn) => btn.closest('[data-slot="alert-dialog-content"]'));

      const dialogText = dialogRows.map((btn) => btn.textContent).join(" ");
      expect(dialogText).not.toContain("Jane Doe");
      expect(dialogText).not.toContain("Alice Chen");
    });

    it("toggles member selection on click", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      const charlieRow = await screen.findByText("Charlie Wang");
      const charlieButton = charlieRow.closest("button")!;
      await user.click(charlieButton);

      // Assign button should show count
      expect(
        screen.getByRole("button", { name: /assign \(1\)/i }),
      ).toBeInTheDocument();

      // Click again to deselect
      await user.click(charlieButton);

      expect(
        screen.queryByRole("button", { name: /assign \(1\)/i }),
      ).not.toBeInTheDocument();
    });

    it("closes on Cancel and resets selection", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      const charlieRow = await screen.findByText("Charlie Wang");
      const charlieButton = charlieRow.closest("button")!;
      await user.click(charlieButton);

      const cancelButton = screen.getByRole("button", { name: /cancel/i });
      await user.click(cancelButton);

      expect(
        screen.queryByText("Select workspace members to assign to this project."),
      ).not.toBeInTheDocument();
    });

    it("calls assignProjectMember for each selected member", async () => {
      vi.mocked(assignProjectMember).mockResolvedValue({
        id: "user-3",
        name: "Charlie Wang",
        email: "charlie@example.com",
        avatarUrl: null,
      });

      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      const charlieRow = await screen.findByText("Charlie Wang");
      const charlieButton = charlieRow.closest("button")!;
      await user.click(charlieButton);

      const confirmButton = screen.getByRole("button", { name: /assign \(1\)/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(assignProjectMember).toHaveBeenCalledWith(
          "ws-1",
          "proj-1",
          "user-3",
        );
      });
    });

    it("shows a success toast after assigning", async () => {
      vi.mocked(assignProjectMember).mockResolvedValue({
        id: "user-3",
        name: "Charlie Wang",
        email: "charlie@example.com",
        avatarUrl: null,
      });

      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      const charlieRow = await screen.findByText("Charlie Wang");
      const charlieButton = charlieRow.closest("button")!;
      await user.click(charlieButton);

      const confirmButton = screen.getByRole("button", { name: /assign \(1\)/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          "1 member assigned to project.",
        );
      });
    });

    it("shows an error toast when assign fails", async () => {
      vi.mocked(assignProjectMember).mockRejectedValueOnce(
        new ApiError("User is already a member of this project", 409, null),
      );

      renderSection(true);
      const user = userEvent.setup();

      const assignButton = await screen.findByRole("button", {
        name: /assign members/i,
      });
      await user.click(assignButton);

      const charlieRow = await screen.findByText("Charlie Wang");
      const charlieButton = charlieRow.closest("button")!;
      await user.click(charlieButton);

      const confirmButton = screen.getByRole("button", { name: /assign \(1\)/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "User is already a member of this project",
        );
      });
    });
  });

  describe("remove member", () => {
    it("opens a confirmation dialog when the remove button is clicked", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      expect(
        screen.getByText(/are you sure you want to remove/i),
      ).toBeInTheDocument();
      expect(screen.getAllByText("Alice Chen")).toHaveLength(2);
    });

    it("calls removeProjectMember on confirm", async () => {
      vi.mocked(removeProjectMember).mockResolvedValueOnce(undefined);

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(removeProjectMember).toHaveBeenCalledWith(
          "ws-1",
          "proj-1",
          "user-1",
        );
      });
    });

    it("closes the dialog without calling API when Cancel is clicked", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const cancelButton = screen.getByRole("button", { name: /cancel/i });
      await user.click(cancelButton);

      expect(removeProjectMember).not.toHaveBeenCalled();
      expect(
        screen.queryByText(/are you sure you want to remove/i),
      ).not.toBeInTheDocument();
    });

    it("shows a loading spinner on the confirm button while removing", async () => {
      let resolvePromise!: (value: void) => void;
      vi.mocked(removeProjectMember).mockImplementationOnce(
        () => new Promise<void>((resolve) => { resolvePromise = resolve; }),
      );

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      expect(confirmButton).toBeDisabled();
      expect(confirmButton).toHaveTextContent(/removing/i);

      resolvePromise();

      await waitFor(() => {
        const dialog = screen.queryByText(/are you sure/i);
        expect(dialog).not.toBeInTheDocument();
      });
    });

    it("shows a success toast on successful removal", async () => {
      vi.mocked(removeProjectMember).mockResolvedValueOnce(undefined);

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          "Member removed from project.",
        );
      });
    });

    it("shows an error toast on API error", async () => {
      vi.mocked(removeProjectMember).mockRejectedValueOnce(
        new ApiError("Cannot remove the project owner", 400, null),
      );

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Cannot remove the project owner",
        );
      });
    });

    it("shows a generic error toast on unexpected errors", async () => {
      vi.mocked(removeProjectMember).mockRejectedValueOnce(
        new Error("Network error"),
      );

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Something went wrong. Please try again.",
        );
      });
    });
  });
});
