import { useState, useRef, useEffect } from "react";
import { LogOut, MoreHorizontal, Settings } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { useTheme } from "@/features/theme/theme-context";
import { getInitials } from "@/lib/utils";
import { WorkspaceSwitcher } from "@/features/workspaces/components/WorkspaceSwitcher";
import { useWorkspaceStore } from "@/store/workspace";

/**
 * Dashboard top navigation bar.
 *
 * Shows the app name, the current user's avatar/name, a theme toggle,
 * and a logout button. Settings and avatar upload will be added
 * alongside the settings page.
 */
export function DashboardNavbar() {
  const activeId = useWorkspaceStore((s) => s.activeId);
  const setActiveId = useWorkspaceStore((s) => s.setActiveId);
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  /**
   * Handle workspace selection from the dropdown.
   * Sets the active workspace in the shared store and navigates
   * to its detail page so the dropdown behaves consistently with
   * the workspace cards on the dashboard.
   */
  const handleWorkspaceChange = (id: string | null) => {
    setActiveId(id);
    if (id) {
      navigate(`/workspaces/${id}`);
    }
  };

  const initials = user ? getInitials(user.name) : "";

  // ── Mobile menu state ──
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (mobileRef.current && !mobileRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="flex h-14 items-center justify-between border-b px-4 sm:px-6">
      {/* Left — brand + user */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={() => navigate("/dashboard")}
          className="text-sm font-semibold tracking-tight cursor-pointer hover:opacity-80 transition-opacity"
        >
          TaskFlow
        </button>
        {user && (
          <>
            <span className="text-muted-foreground hidden text-xs sm:inline">
              /
            </span>
            <span className="text-muted-foreground hidden text-sm sm:inline">
              {user.name}
            </span>
          </>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        <WorkspaceSwitcher activeId={activeId} onWorkspaceChange={handleWorkspaceChange} />

        {/* Avatar — always visible */}
        {user && (
          <div
            className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary select-none"
            title={user.name}
            aria-hidden
          >
            {initials}
          </div>
        )}

        {/* ── Desktop: inline actions (md+) ── */}
        <div className="hidden md:flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/settings")}
            aria-label="Settings"
            className="cursor-pointer"
          >
            <Settings className="size-4" />
            <span>Settings</span>
          </Button>

          <ThemeToggle />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            aria-label="Log out"
            className="cursor-pointer"
          >
            <LogOut className="size-4" />
            {logoutMutation.isPending ? "Logging out…" : "Log out"}
          </Button>
        </div>

        {/* ── Mobile: overflow menu (< md) ── */}
        <div className="md:hidden relative" ref={mobileRef}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="More options"
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" />
          </Button>

          {mobileOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-md border bg-popover p-1 shadow-md z-50">
              <div className="space-y-1 py-1">
                <button
                  onClick={() => {
                    navigate("/settings");
                    setMobileOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-sm hover:bg-accent transition-colors cursor-pointer"
                >
                  <Settings className="size-4 text-muted-foreground" />
                  Settings
                </button>

                <div className="border-t my-1" />

                <button
                  onClick={() => {
                    toggleTheme();
                    setMobileOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-sm px-2 py-2 text-sm hover:bg-accent transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground text-xs">Theme</span>
                  </span>
                  <span className="text-muted-foreground text-xs capitalize">
                    {theme === "system" ? "System" : theme}
                  </span>
                </button>

                <div className="border-t my-1" />

                <button
                  onClick={() => {
                    logoutMutation.mutate();
                    setMobileOpen(false);
                  }}
                  disabled={logoutMutation.isPending}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-sm hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="size-4 text-muted-foreground" />
                  {logoutMutation.isPending ? "Logging out…" : "Log out"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
