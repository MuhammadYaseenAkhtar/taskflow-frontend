import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MembersSection } from "./MembersSection";
import { getMembers, removeMember } from "@/features/members/api/members.api";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-error";

vi.mock("@/features/members/api/members.api", () => ({
  getMembers: vi.fn(),
  removeMember: vi.fn(),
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

const MOCK_MEMBERS = [
  {
    id: "user-self",
    name: "Jane Doe",
    email: "jane@example.com",
    avatarUrl: null,
    role: "OWNER" as const,
  },
  {
    id: "user-1",
    name: "Alice Chen",
    email: "alice@example.com",
    avatarUrl: null,
    role: "MEMBER" as const,
  },
  {
    id: "user-2",
    name: "Bob Martinez",
    email: "bob@example.com",
    avatarUrl: null,
    role: "MEMBER" as const,
  },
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
      <MembersSection workspaceId="ws-1" isOwner={isOwner} />
    </QueryClientProvider>,
  );
}

describe("MembersSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: CURRENT_USER,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });
    vi.mocked(getMembers).mockResolvedValue(MOCK_MEMBERS);
  });

  describe("loading state", () => {
    it("shows skeleton placeholders while fetching members", () => {
      vi.mocked(getMembers).mockImplementationOnce(
        () => new Promise(() => {}),
      );

      renderSection();

      expect(screen.getByText("Members")).toBeInTheDocument();
      expect(screen.getByText("Loading members…")).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows empty state when there are no members", async () => {
      vi.mocked(getMembers).mockResolvedValueOnce([]);

      renderSection();

      expect(
        await screen.findByText("No members yet"),
      ).toBeInTheDocument();
    });
  });

  describe("owner view", () => {
    it("renders the member count", async () => {
      renderSection(true);

      expect(
        await screen.findByText(/3 members in this workspace/i),
      ).toBeInTheDocument();
    });

    it("shows member names and emails", async () => {
      renderSection(true);

      expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
      expect(await screen.findByText("Alice Chen")).toBeInTheDocument();
      expect(await screen.findByText("Bob Martinez")).toBeInTheDocument();

      expect(screen.getByText("jane@example.com")).toBeInTheDocument();
      expect(screen.getByText("alice@example.com")).toBeInTheDocument();
      expect(screen.getByText("bob@example.com")).toBeInTheDocument();
    });

    it("identifies the current user with (you) label", async () => {
      renderSection(true);

      expect(await screen.findByText("(you)")).toBeInTheDocument();
    });

    it("shows role badges (Owner vs Member)", async () => {
      renderSection(true);

      expect(await screen.findByText("Owner")).toBeInTheDocument();
      const memberBadges = screen.getAllByText("Member");
      expect(memberBadges).toHaveLength(2);
    });

    it("shows remove buttons on other members but not on self", async () => {
      renderSection(true);

      const removeButtons = await screen.findAllByTitle("Remove member");
      expect(removeButtons).toHaveLength(2);
    });
  });

  describe("member (non-owner) view", () => {
    it("shows member list without remove buttons", async () => {
      renderSection(false);

      expect(await screen.findByText("Alice Chen")).toBeInTheDocument();
      expect(screen.queryByTitle("Remove member")).not.toBeInTheDocument();
    });

    it("shows a restricted message", async () => {
      renderSection(false);

      expect(
        await screen.findByText(
          /only workspace owners can remove members/i,
        ),
      ).toBeInTheDocument();
    });
  });

  describe("remove member mutation", () => {
    it("opens a confirmation dialog when the remove button is clicked", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      expect(
        screen.getByText(/are you sure you want to remove/i),
      ).toBeInTheDocument();
      // Name appears in both the member row and the dialog's strong tag
      expect(screen.getAllByText("Alice Chen")).toHaveLength(2);
    });

    it("calls removeMember with workspaceId and userId on confirm", async () => {
      vi.mocked(removeMember).mockResolvedValueOnce(undefined);

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const removeButton = screen.getByRole("button", { name: /remove/i });
      await user.click(removeButton);

      await waitFor(() => {
        expect(removeMember).toHaveBeenCalledWith("ws-1", "user-1");
      });
    });

    it("closes the dialog without calling API when Cancel is clicked", async () => {
      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const cancelButton = screen.getByRole("button", { name: /cancel/i });
      await user.click(cancelButton);

      expect(removeMember).not.toHaveBeenCalled();
      expect(
        screen.queryByText(/are you sure you want to remove/i),
      ).not.toBeInTheDocument();
    });

    it("shows a loading spinner on the confirm button while removing", async () => {
      let resolvePromise!: (value: void) => void;
      vi.mocked(removeMember).mockImplementationOnce(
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
      vi.mocked(removeMember).mockResolvedValueOnce(undefined);

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          "Member removed from workspace.",
        );
      });
    });

    it("shows an error toast on API error", async () => {
      vi.mocked(removeMember).mockRejectedValueOnce(
        new ApiError("Cannot remove the workspace owner", 400, null),
      );

      renderSection(true);
      const user = userEvent.setup();

      const removeButtons = await screen.findAllByTitle("Remove member");
      await user.click(removeButtons[0]);

      const confirmButton = screen.getByRole("button", { name: /remove/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Cannot remove the workspace owner",
        );
      });
    });

    it("shows a generic error toast on unexpected errors", async () => {
      vi.mocked(removeMember).mockRejectedValueOnce(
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
