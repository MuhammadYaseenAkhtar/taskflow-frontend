import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { InviteSection } from "./InviteSection";
import type { InviteItem } from "@/features/invites/api/invites.api";
import {
  sendInvite,
  getInvites,
  cancelInvite,
} from "@/features/invites/api/invites.api";

vi.mock("@/features/invites/api/invites.api", () => ({
  sendInvite: vi.fn(),
  getInvites: vi.fn(),
  cancelInvite: vi.fn(),
}));

function renderSection(isOwner = true) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <InviteSection workspaceId="ws-1" isOwner={isOwner} />
    </QueryClientProvider>,
  );
}

function getSubmitButton() {
  return screen.getByRole("button", { name: /send invite/i });
}

function submitForm() {
  fireEvent.submit(screen.getByTestId("invite-form"));
}

describe("InviteSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getInvites).mockResolvedValue([]);
  });

  describe("role-based rendering", () => {
    it("shows the invite form for owners", async () => {
      renderSection(true);

      expect(screen.getByLabelText("Email address")).toBeInTheDocument();
      expect(getSubmitButton()).toBeInTheDocument();
    });

    it("shows a restricted message for members", () => {
      renderSection(false);

      expect(
        screen.getByText(/only workspace owners can send invitations/i),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
    });
  });

  describe("form validation", () => {
    it("shows validation error when submitting an empty email", async () => {
      renderSection();

      submitForm();

      expect(
        await screen.findByText(/please enter a valid email/i),
      ).toBeInTheDocument();
    });

    it("shows validation error for an invalid email format", async () => {
      renderSection();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email address"), "not-an-email");
      submitForm();

      expect(
        await screen.findByText(/please enter a valid email/i),
      ).toBeInTheDocument();
    });
  });

  describe("send mutation", () => {
    it("calls sendInvite with workspaceId and email on valid submit", async () => {
      vi.mocked(sendInvite).mockResolvedValueOnce({
        id: "inv-3",
        email: "test@example.com",
        status: "PENDING",
        expiresAt: "",
        createdAt: "",
      });

      renderSection();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email address"), "test@example.com");
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(sendInvite).toHaveBeenCalledWith("ws-1", "test@example.com");
      });
    });

    it("does not call sendInvite when validation fails", async () => {
      renderSection();

      submitForm();

      await waitFor(() => {
        expect(sendInvite).not.toHaveBeenCalled();
      });
    });
  });

  describe("loading state", () => {
    it("shows a spinner and disables the button while sending", async () => {
      let resolvePromise!: (value: InviteItem) => void;
      vi.mocked(sendInvite).mockImplementationOnce(
        () =>
          new Promise<InviteItem>((resolve) => {
            resolvePromise = resolve;
          }),
      );

      renderSection();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email address"), "test@example.com");

      const submitButton = getSubmitButton();
      await user.click(submitButton);

      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent(/sending/i);

      resolvePromise({
        id: "inv-3",
        email: "test@example.com",
        status: "PENDING",
        expiresAt: "",
        createdAt: "",
      });

      await waitFor(() => {
        expect(getSubmitButton()).not.toBeDisabled();
      });
    });
  });

  describe("invites list", () => {
    it("shows loading spinner while fetching invites", () => {
      vi.mocked(getInvites).mockImplementationOnce(
        () => new Promise(() => {}),
      );

      renderSection();

      expect(
        screen.getByLabelText("Loading invites"),
      ).toBeInTheDocument();
    });

    it("renders pending invites when data is loaded", async () => {
      vi.mocked(getInvites).mockResolvedValueOnce([
        {
          id: "inv-1",
          email: "alice@example.com",
          status: "PENDING",
          expiresAt: "2025-01-03T00:00:00Z",
          createdAt: "2025-01-01T00:00:00Z",
        },
      ]);

      renderSection();

      expect(await screen.findByText("alice@example.com")).toBeInTheDocument();
      expect(
        await screen.findByText(/pending invites/i),
      ).toBeInTheDocument();
    });

    it("shows empty state when there are no pending invites", async () => {
      vi.mocked(getInvites).mockResolvedValueOnce([]);

      renderSection();

      expect(
        await screen.findByText(/no pending invites/i),
      ).toBeInTheDocument();
    });

    it("filters out non-pending invites", async () => {
      vi.mocked(getInvites).mockResolvedValueOnce([
        {
          id: "inv-1",
          email: "alice@example.com",
          status: "PENDING",
          expiresAt: "2025-01-03T00:00:00Z",
          createdAt: "2025-01-01T00:00:00Z",
        },
        {
          id: "inv-2",
          email: "bob@example.com",
          status: "ACCEPTED",
          expiresAt: "2025-01-02T00:00:00Z",
          createdAt: "2025-01-01T00:00:00Z",
        },
      ]);

      renderSection();

      expect(await screen.findByText("alice@example.com")).toBeInTheDocument();
      expect(screen.queryByText("bob@example.com")).not.toBeInTheDocument();
    });
  });

  describe("cancel mutation", () => {
    it("calls cancelInvite with workspaceId and inviteId when cancel button is clicked", async () => {
      vi.mocked(getInvites).mockResolvedValueOnce([
        {
          id: "inv-1",
          email: "alice@example.com",
          status: "PENDING",
          expiresAt: "",
          createdAt: "",
        },
      ]);
      vi.mocked(cancelInvite).mockResolvedValueOnce(undefined);

      renderSection();

      const cancelButton = await screen.findByTitle("Cancel invite");
      const user = userEvent.setup();
      await user.click(cancelButton);

      await waitFor(() => {
        expect(cancelInvite).toHaveBeenCalledWith("ws-1", "inv-1");
      });
    });
  });
});
