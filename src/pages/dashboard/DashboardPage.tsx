import { Link } from "react-router";
import { Briefcase, Crown, Users } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useWorkspaceStats } from "@/features/dashboard/hooks/useWorkspaceStats";
import { StatCard } from "@/features/dashboard/components/StatCard";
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
  const { total, owned, member, isLoading: isStatsLoading } =
    useWorkspaceStats();
  const activeId = useWorkspaceStore((s) => s.activeId);

  const isLoadingPage = isLoading || isStatsLoading;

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
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-10 lg:max-w-2xl">
        {user && (
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            <div className="mb-5 flex size-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary ring-4 ring-primary/5 select-none">
              {getInitials(user.name)}
            </div>

            {/* Name */}
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {user.name}
            </h1>

            {/* Email */}
            <p className="text-muted-foreground mt-2 text-sm">
              {user.email}
            </p>
          </div>
        )}

        {/* Quick stats row */}
        <div className="mt-10 w-full">
          <div className="rounded-xl bg-muted/30 p-4 ring-1 ring-foreground/5 sm:p-5">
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

        {/* Workspace status */}
        <div className="mt-8">
          {activeId ? (
            <Link
              to={`/workspaces/${activeId}`}
              className="text-muted-foreground inline-flex items-center gap-2 text-sm underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              <span className="inline-block size-2 rounded-full bg-emerald-500/70" />
              Active workspace selected
            </Link>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <p className="text-muted-foreground text-sm">
                No workspace selected. Create or switch to a workspace to get started.
              </p>
              <p className="text-muted-foreground/50 text-xs">
                Use the workspace switcher in the navbar above.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
