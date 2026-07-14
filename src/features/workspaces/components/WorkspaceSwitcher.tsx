import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateWorkspaceDialog } from "@/features/workspaces/components/CreateWorkspaceDialog";
import { listWorkspaces } from "@/features/workspaces/api/workspace.api";
import type { WorkspaceItem } from "@/features/workspaces/api/workspace.api";

interface WorkspaceSwitcherProps {
  activeId: string | null;
  onWorkspaceChange: (id: string | null) => void;
}

/**
 * Workspace switcher dropdown.
 *
 * Fetches the user's accessible workspaces and lets them pick one.
 * The "New workspace" button at the bottom opens the CreateWorkspaceDialog.
 */
export function WorkspaceSwitcher({ activeId, onWorkspaceChange }: WorkspaceSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data: workspaces, isLoading, isError } = useQuery({
    queryKey: ["workspaces"],
    queryFn: listWorkspaces,
    staleTime: 1000 * 60 * 2,
  });

  const activeWorkspace = workspaces?.find((w) => w.id === activeId) ?? null;

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(!open)}
        className="cursor-pointer gap-2"
      >
        <span
          className={
            activeWorkspace
              ? "text-sm font-medium"
              : "text-muted-foreground text-sm"
          }
        >
          {activeWorkspace?.name ?? "No workspace"}
        </span>
        <ChevronDown
          className={`size-3.5 text-muted-foreground transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </Button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute left-0 top-full mt-1 w-56 rounded-md border bg-popover p-1 shadow-md z-50">
          <div className="py-1">
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Workspaces
            </div>

            {isLoading && (
              <div className="flex items-center justify-center gap-2 px-2 py-3 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                Loading…
              </div>
            )}

            {isError && (
              <div className="px-2 py-3 text-center text-xs text-destructive">
                Failed to load workspaces
              </div>
            )}

            {!isLoading && !isError && workspaces && workspaces.length > 0 && (
              <div>
                {workspaces.map((ws: WorkspaceItem) => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      onWorkspaceChange(ws.id);
                      setOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent transition-colors"
                  >
                    <span>{ws.name}</span>
                    {activeId === ws.id && (
                      <Check className="size-3.5 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {!isLoading && !isError && workspaces && workspaces.length === 0 && (
              <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                No workspaces yet
              </div>
            )}
          </div>

          <div className="my-1 border-t" />

          {/* New workspace action */}
          <div className="px-1 pb-1">
            <Button
              variant="default"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="cursor-pointer w-full"
            >
              <Plus className="size-4" />
              New workspace
            </Button>
          </div>
        </div>
      )}

      {/* CreateWorkspaceDialog rendered unconditionally so the AlertDialog portal works reliably */}
      <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
