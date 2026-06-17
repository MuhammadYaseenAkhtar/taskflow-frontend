import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/hooks/useLogout";

/**
 * Draws the user's initials from their name.
 * Handles single-word names gracefully.
 */
function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");
}

/**
 * Dashboard top navigation bar.
 *
 * Shows the app name, the current user's avatar/name, a theme toggle,
 * and a logout button. Settings and avatar upload will be added
 * alongside the settings page.
 */
export function DashboardNavbar() {
  const { user } = useAuth();
  const logoutMutation = useLogout();

  const initials = user ? getInitials(user.name) : "";

  return (
    <header className="flex h-14 items-center justify-between border-b px-6">
      {/* Left — brand + user */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold tracking-tight">TaskFlow</span>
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

      {/* Right — avatar, theme, logout */}
      <div className="flex items-center gap-1">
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
