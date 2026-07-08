import { Link } from "react-router";
import { AlertTriangle, Briefcase, Crown, Users, FolderOpen, ArrowRight, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useWorkspaceStats } from "@/features/dashboard/hooks/useWorkspaceStats";
import { StatCard } from "@/features/dashboard/components/StatCard";
import { WorkspaceCard } from "@/features/dashboard/components/WorkspaceCard";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { useWorkspaceStore } from "@/store/workspace";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import { CreateWorkspaceDialog } from "@/features/workspaces/components/CreateWorkspaceDialog";

/**
 * Dashboard page.
 *
 * Authenticated users land here after login.
 * Shows a top navbar and the main content area.
 */
function DashboardPage() {
  const { user, isLoading, error: authError } = useAuth();
  const { workspaces, total, owned, member, isLoading: isStatsLoading, error: statsError } =
    useWorkspaceStats();
  const activeId = useWorkspaceStore((s) => s.activeId);
  const setActiveId = useWorkspaceStore((s) => s.setActiveId);
  const activeWorkspace = workspaces.find((w) => w.id === activeId);

  const isLoadingPage = isLoading || isStatsLoading;

  // ── Auth error state (non-401 errors like 500) ──
  if (!isLoading && authError) {
    return (
      <div className="flex min-h-svh flex-col">
        <DashboardNavbar />
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 lg:max-w-2xl">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-destructive/20 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="size-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-medium text-destructive">
                Failed to load your profile
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {authError instanceof Error ? authError.message : "Something went wrong. Please try again."}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="mt-2 cursor-pointer"
            >
              Refresh page
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (isLoadingPage) {
    return (
      <div className="flex min-h-svh flex-col">
        <DashboardNavbar />
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-6 px-4 lg:max-w-2xl">
          {/* Avatar skeleton */}
          <div className="size-16 animate-pulse rounded-full bg-muted" />
          {/* Name skeleton */}
          <div className="flex flex-col items-center gap-2">
            <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-40 animate-pulse rounded-md bg-muted" />
          </div>
          {/* Stats skeleton */}
          <div className="mt-6 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
          </div>
          {/* Workspace cards skeleton */}
          <div className="mt-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-10 lg:max-w-2xl">
        {user && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out flex flex-col items-center text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary ring-4 ring-primary/5 select-none">
              {getInitials(user.name)}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {user.name}
            </h1>
            <p className="text-muted-foreground mt-1.5 text-sm">
              {user.email}
            </p>
          </div>
        )}

        {/* Quick stats row */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out delay-150 mt-10 w-full">
          <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
            <div className="mb-4 flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <LayoutDashboard className="size-3.5" />
              Overview
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
              <StatCard
                icon={<Briefcase className="size-5" />}
                value={total}
                label="Total workspaces"
              />
              <StatCard
                icon={<Crown className="size-5" />}
                value={owned}
                label="Owned"
              />
              <StatCard
                icon={<Users className="size-5" />}
                value={member}
                label="As member"
              />
            </div>
          </div>
        </div>

        {/* Stats error state */}
        {statsError && (
          <div className="animate-in fade-in duration-300 mt-10 w-full">
            <div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3">
              <AlertTriangle className="size-5 shrink-0 text-destructive" />
              <div className="min-w-0 text-sm">
                <p className="font-medium text-destructive">Failed to load workspaces</p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {statsError instanceof Error ? statsError.message : "Something went wrong. Please try again."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Workspace cards grid */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out delay-300 mt-10 w-full">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <FolderOpen className="size-4 text-muted-foreground" />
              Workspaces
            </h2>
            <CreateWorkspaceDialog />
          </div>

          {workspaces.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {workspaces.map((ws) => (
                <WorkspaceCard
                  key={ws.id}
                  workspace={ws}
                  isActive={ws.id === activeId}
                  onSelect={setActiveId}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-8 text-center">
              <FolderOpen className="size-10 text-muted-foreground/50" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  No workspaces yet
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Create a workspace to get started with TaskFlow.
                </p>
              </div>
              <CreateWorkspaceDialog />
            </div>
          )}
        </div>

        {/* Active workspace CTA */}
        {activeWorkspace && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out delay-500 mt-10 w-full">
            <Link
              to={`/workspaces/${activeId}`}
              className="group flex items-center justify-between rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-all duration-200 hover:ring-primary/20 sm:p-5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  Active workspace
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold">
                  {activeWorkspace.name}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-xs transition-all duration-200 group-hover:bg-primary/90">
                Open
                <ArrowRight className="size-3.5" />
              </span>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

export default DashboardPage;
