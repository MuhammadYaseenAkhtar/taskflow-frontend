import { LogOut, Settings } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { getInitials } from "@/lib/utils";
import { WorkspaceSwitcher } from "@/features/workspaces/components/WorkspaceSwitcher";

interface DashboardNavbarProps {
  activeId?: string | null;
  onWorkspaceChange?: (id: string | null) => void;
}

/**
 * Dashboard top navigation bar.
 *
 * Shows the app name, the current user's avatar/name, a theme toggle,
 * and a logout button. Settings and avatar upload will be added
 * alongside the settings page.
 */
export function DashboardNavbar({
  activeId = null,
  onWorkspaceChange = () => {},
}: DashboardNavbarProps) {
  const { user } = useAuth();
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  const initials = user ? getInitials(user.name) : "";

  return (
    <header className="flex h-14 items-center justify-between border-b px-6">
      {/* Left — brand + user */}
      <div className="flex items-center gap-3">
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

      {/* Right — create, avatar, theme, logout */}
      <div className="flex items-center gap-1">
        <WorkspaceSwitcher activeId={activeId} onWorkspaceChange={onWorkspaceChange} />
        {/* Avatar circle — placeholder for future image upload */}
        {user && (
          <div
            className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary select-none"
            title={user.name}
            aria-hidden
          >
            {initials}
          </div>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/settings")}
          aria-label="Settings"
          className="cursor-pointer"
        >
          <Settings className="size-4" />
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
    </header>
  );
}
