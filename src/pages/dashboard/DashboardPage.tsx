import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";

/**
 * Dashboard page.
 *
 * Authenticated users land here after login.
 * Shows a top navbar and the main content area.
 */
function DashboardPage() {
  const { user, isLoading } = useAuth();
  const [activeId, setActiveId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar activeId={activeId} onWorkspaceChange={setActiveId} />
      <main className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome{user ? `, ${user.name}` : ""}
          </h1>
          {activeId ? (
            <p className="text-muted-foreground mt-2 text-sm">
              Workspace selected
            </p>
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
