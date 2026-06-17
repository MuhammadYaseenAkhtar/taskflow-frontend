import { useAuth } from "@/features/auth/hooks/useAuth";

/**
 * Dashboard page.
 *
 * Authenticated users land here after login.
 * Shows the user's name and a call to action.
 */
function DashboardPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome{user ? `, ${user.name}` : ""}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Start by creating a workspace.
        </p>
      </div>
    </div>
  );
}

export default DashboardPage;
