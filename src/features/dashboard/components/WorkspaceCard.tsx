import { Link } from "react-router";
import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkspaceItem } from "@/features/workspaces/api/workspace.api";

const ROLE_LABELS: Record<WorkspaceItem["role"], string> = {
  OWNER: "Owner",
  MEMBER: "Member",
};

/**
 * A card representing a single workspace on the dashboard grid.
 *
 * Shows the workspace name, role badge, and links to the
 * workspace detail page. The active workspace is visually
 * highlighted with a ring.
 */
export function WorkspaceCard({
  workspace,
  isActive,
  onSelect,
}: {
  workspace: WorkspaceItem;
  isActive: boolean;
  onSelect?: (id: string) => void;
}) {
  return (
    <Link
      to={`/workspaces/${workspace.id}`}
      onClick={() => onSelect?.(workspace.id)}
      className={cn(
        "group flex items-center justify-between rounded-xl bg-card p-4 ring-1 transition-all duration-200 hover:ring-2 sm:p-5",
        isActive
          ? "bg-primary/[0.03] ring-primary/60 hover:ring-primary/80"
          : "ring-foreground/10 hover:ring-foreground/20",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold sm:text-base">
          {workspace.name}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <p className="text-muted-foreground text-xs">
            Created {new Date(workspace.createdAt).toLocaleDateString()}
          </p>
          {isActive && (
            <span className="inline-block size-1.5 rounded-full bg-emerald-500" />
          )}
        </div>
      </div>

      <div className="ml-3 shrink-0">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
            workspace.role === "OWNER"
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground",
          )}
        >
          {workspace.role === "OWNER" && <Crown className="size-3" />}
          {ROLE_LABELS[workspace.role]}
        </span>
      </div>
    </Link>
  );
}
