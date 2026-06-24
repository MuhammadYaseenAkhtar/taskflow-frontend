import { Link } from "react-router";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { useWorkspaceStore } from "@/store/workspace";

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
      <main className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome{user ? `, ${user.name}` : ""}
          </h1>
          {activeId ? (
            <Link
              to={`/workspaces/${activeId}`}
              className="text-muted-foreground mt-2 text-sm underline-offset-2 hover:underline transition-colors hover:text-foreground"
            >
              Workspace selected
            </Link>
          ) : (
            <p className="text-muted-foreground mt-2 text-sm">
              Select or create a workspace to get started.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
