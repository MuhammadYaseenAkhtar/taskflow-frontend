import { Link } from "react-router";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { useWorkspaceStore } from "@/store/workspace";
import { getInitials } from "@/lib/utils";

/**
 * Dashboard page.
 *
 * Authenticated users land here after login.
 * Shows a top navbar and the main content area.
 */
function DashboardPage() {
  const { user, isLoading } = useAuth();
  const activeId = useWorkspaceStore((s) => s.activeId);

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4">
        {user && (
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary select-none">
              {getInitials(user.name)}
            </div>

            {/* Name */}
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome back, {user.name}
            </h1>

            {/* Email */}
            <p className="text-muted-foreground mt-1.5 text-sm">
              {user.email}
            </p>
          </div>
        )}

        {/* Workspace status */}
        <div className="mt-8">
          {activeId ? (
            <Link
              to={`/workspaces/${activeId}`}
              className="text-muted-foreground inline-flex items-center gap-1.5 text-sm underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              <span className="inline-block size-2 rounded-full bg-primary/60" />
              Active workspace selected
            </Link>
          ) : (
            <p className="text-muted-foreground text-sm">
              Select or create a workspace to get started.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
