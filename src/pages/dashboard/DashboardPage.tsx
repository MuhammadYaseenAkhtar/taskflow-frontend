/**
 * Dashboard page — placeholder.
 *
 * Authenticated users land here after login.
 * Will be expanded with workspaces, projects, and tasks.
 */
function DashboardPage() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Welcome to TaskFlow. Start by creating a workspace.
        </p>
      </div>
    </div>
  );
}

export default DashboardPage;
