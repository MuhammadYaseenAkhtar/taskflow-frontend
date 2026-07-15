import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Check, Copy, Loader2, Mail, Plus, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-error";
import { sendInvite, cancelInvite, getInvites, type InviteItem } from "@/features/invites/api/invites.api";
import {
  sendInviteSchema,
  type SendInviteFormData,
} from "@/features/invites/schemas/invites.schemas";

/** Status badge color mapping. */
/**
 * Format an ISO expiry timestamp for display.
 * Module-level to avoid impure Date.now() call inside the component.
 */
function formatExpiry(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  const hours = Math.round(diff / (1000 * 60 * 60));
  if (hours <= 0) return "Expiring soon";
  if (hours < 24) return `${hours}h remaining`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h remaining`;
}

const STATUS_STYLES: Record<string, string> = {
  PENDING:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  ACCEPTED:
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-muted text-muted-foreground line-through",
  EXPIRED: "bg-muted text-muted-foreground",
};

/* ── localStorage helpers ── */

const INVITE_LINKS_KEY = (wid: string) => `tf_invite_links_${wid}`;

function getStoredInviteLinks(workspaceId: string): Record<string, string> {
  try {
    return JSON.parse(
      localStorage.getItem(INVITE_LINKS_KEY(workspaceId)) || "{}",
    );
  } catch {
    return {};
  }
}

function storeInviteLink(
  workspaceId: string,
  inviteId: string,
  link: string,
) {
  const links = getStoredInviteLinks(workspaceId);
  links[inviteId] = link;
  localStorage.setItem(
    INVITE_LINKS_KEY(workspaceId),
    JSON.stringify(links),
  );
}

function removeInviteLink(workspaceId: string, inviteId: string) {
  const links = getStoredInviteLinks(workspaceId);
  delete links[inviteId];
  localStorage.setItem(
    INVITE_LINKS_KEY(workspaceId),
    JSON.stringify(links),
  );
}

interface InviteSectionProps {
  workspaceId: string;
  isOwner: boolean;
}

/**
 * Invite section for the workspace detail page.
 *
 * - OWNERs see: invite form + pending invites list (with cancel + copy link)
 * - MEMBERs see: restricted message
 */
export function InviteSection({ workspaceId, isOwner }: InviteSectionProps) {
  const [storedLinks, setStoredLinks] = useState<Record<string, string>>(() =>
    getStoredInviteLinks(workspaceId),
  );
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const {
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SendInviteFormData>({
    resolver: zodResolver(sendInviteSchema),
    defaultValues: { email: "" },
  });

  const { field } = useController({ name: "email", control });

  const queryClient = useQueryClient();

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(id);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const {
    data: invites,
    isLoading: isListLoading,
    isError: isListError,
    error: listError,
  } = useQuery<InviteItem[]>({
    queryKey: ["invites", workspaceId],
    queryFn: () => getInvites(workspaceId),
  });

  const pendingInvites = invites?.filter(
    (inv) => inv.status === "PENDING",
  );

  const { mutate, isPending } = useMutation({
    mutationFn: (email: string) => sendInvite(workspaceId, email),
    onSuccess: (data) => {
      if (data.inviteLink) {
        storeInviteLink(workspaceId, data.id, data.inviteLink);
        setStoredLinks((prev) => ({ ...prev, [data.id]: data.inviteLink! }));
      }
      toast.success("Invitation sent!");
      queryClient.invalidateQueries({ queryKey: ["invites", workspaceId] });
      setValue("email", "");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const handleSendInvite = (data: SendInviteFormData) => {
    mutate(data.email);
  };

  const { mutate: cancelMutate, isPending: isCancelling } = useMutation({
    mutationFn: (inviteId: string) => cancelInvite(workspaceId, inviteId),
    onSuccess: (_data, inviteId) => {
      removeInviteLink(workspaceId, inviteId);
      setStoredLinks((prev) => {
        const next = { ...prev };
        delete next[inviteId];
        return next;
      });
      toast.success("Invitation cancelled.");
      queryClient.invalidateQueries({ queryKey: ["invites", workspaceId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const handleCancelInvite = (inviteId: string) => {
    cancelMutate(inviteId);
  };

  if (!isOwner) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              <UserPlus className="size-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle>Invite members</CardTitle>
              <CardDescription>
                Only workspace owners can send invitations
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            You must be the workspace owner to invite new members.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
            <UserPlus className="size-5 text-primary" />
          </div>
          <div>
            <CardTitle>Invite members</CardTitle>
            <CardDescription>
              Send an invitation to join this workspace
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* ── Invite form ── */}
        <form onSubmit={handleSubmit(handleSendInvite)} data-testid="invite-form">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                id="invite-email"
                type="email"
                autoComplete="email"
                placeholder="colleague@example.com"
                aria-invalid={!!errors.email}
                {...field}
              />
              {errors.email && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={isSubmitting || isPending}
              className="shrink-0 cursor-pointer"
            >
              {isSubmitting || isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  Send invite
                </>
              )}
            </Button>
          </div>
        </form>

        {/* ── Error state ── */}
        {isListError && (
          <div className="mt-6 rounded-lg border border-dashed p-6 text-center">
            <p className="text-sm text-destructive">
              {listError instanceof ApiError
                ? listError.message
                : "Failed to load invites"}
            </p>
          </div>
        )}

        {/* ── Pending invites list ── */}
        {isListLoading && (
          <div className="mt-6 flex items-center justify-center py-6">
            <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Loading invites" />
          </div>
        )}

        {!isListLoading && pendingInvites && pendingInvites.length > 0 && (
          <div className="mt-6">
            <p className="mb-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Pending invites ({pendingInvites.length})
            </p>
            <div className="space-y-2">
              {pendingInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5 ring-1 ring-foreground/5 transition-shadow duration-200 hover:ring-foreground/10"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Mail className="size-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {invite.email}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {formatExpiry(invite.expiresAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {storedLinks[invite.id] && (
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(storedLinks[invite.id], invite.id)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 px-2 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 hover:text-emerald-800 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-900/50 dark:hover:text-emerald-200 cursor-pointer"
                        title="Copy invite link"
                      >
                        {copiedIndex === invite.id ? (
                          <>
                            <Check className="size-3" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" />
                            Copy link
                          </>
                        )}
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[invite.status] ?? "bg-muted text-muted-foreground"}`}
                    >
                      {invite.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCancelInvite(invite.id)}
                      disabled={isCancelling}
                      className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                      title="Cancel invite"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Empty state (no pending invites) ── */}
        {!isListLoading && pendingInvites && pendingInvites.length === 0 && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
            <Mail className="size-8 text-muted-foreground/50" />
            <div>
              <p className="text-sm font-medium text-foreground">
                No pending invites
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                Invitations you send will appear here.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
