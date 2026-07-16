import { ArrowLeft, Building2, Columns3, ListTodo, Users } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-error";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { useWorkspaceStore } from "@/store/workspace";
import { getProject } from "@/features/projects/api/project.api";
import { ProjectMembersSection } from "@/features/projectMembers/components/ProjectMembersSection";
import { TasksSection } from "@/features/tasks/components/TasksSection";
import { KanbanBoard } from "@/features/tasks/components/KanbanBoard";
import { getWorkspace } from "@/features/workspaces/api/workspace.api";

/** Tab configuration for the project detail page. */
const TABS = [
  { id: "tasks" as const, label: "Tasks", icon: ListTodo },
  { id: "members" as const, label: "Members", icon: Users },
];

function ProjectDetailPage() {
  const [view, setView] = useState<"list" | "board">("list");
  const navigate = useNavigate();
  const { workspaceId, projectId } = useParams<{
    workspaceId: string;
    projectId: string;
  }>();
  const [searchParams, setSearchParams] = useSearchParams();

  // Sync the URL workspace ID to the Zustand store during render
  // so the navbar shows the correct workspace name on page refresh.
  const activeId = useWorkspaceStore((s) => s.activeId);
  const setActiveId = useWorkspaceStore((s) => s.setActiveId);

  if (workspaceId && activeId !== workspaceId) {
    setActiveId(workspaceId);
  }

  const rawTab = searchParams.get("tab");
  const activeTab = TABS.some((t) => t.id === rawTab)
    ? (rawTab as "tasks" | "members")
    : "tasks";

  const {
    data: project,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["project", workspaceId, projectId],
    queryFn: () => getProject(workspaceId!, projectId!),
    enabled: !!workspaceId && !!projectId,
  });

  const { data: workspace } = useQuery({
    queryKey: ["workspaces", workspaceId],
    queryFn: () => getWorkspace(workspaceId!),
    enabled: !!workspaceId,
  });

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6 sm:py-10 lg:max-w-4xl">
        <Link
          to={`/workspaces/${workspaceId}?tab=projects`}
          className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Projects
        </Link>

        {isLoading && (
          <div className="animate-pulse">
            <div className="flex items-start gap-4">
              <div className="size-12 shrink-0 rounded-xl bg-muted" />
              <div className="flex-1 space-y-3">
                <div className="h-7 w-48 rounded bg-muted" />
                <div className="h-4 w-72 rounded bg-muted" />
                <div className="h-3 w-32 rounded bg-muted" />
              </div>
            </div>
          </div>
        )}

        {isError && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <p className="text-sm text-destructive">
              {error instanceof ApiError && error.status === 404
                ? "Project not found"
                : error instanceof ApiError && error.status === 422
                  ? "Invalid project ID"
                  : error instanceof Error
                    ? error.message
                    : "Failed to load project"}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/dashboard")}
              className="mt-4 cursor-pointer"
            >
              <ArrowLeft className="mr-1.5 size-3.5" />
              Back to Dashboard
            </Button>
          </div>
        )}

        {project && (
          <>
            <div className="flex items-start gap-4">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 shrink-0">
                <Building2 className="size-6 text-primary" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                  {project.name}
                </h1>
                {project.description && (
                  <p className="text-muted-foreground mt-1.5 text-sm">
                    {project.description}
                  </p>
                )}
                <p className="text-muted-foreground mt-3 text-xs">
                  Created{" "}
                  {new Date(project.createdAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>

            {/* ── Tab bar ── */}
            <div className="mt-10 border-b border-border overflow-x-auto">
              <nav className="flex min-w-max gap-1" aria-label="Project tabs">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() =>
                        setSearchParams((prev) => {
                          prev.set("tab", tab.id);
                          return prev;
                        })}
                      className={`flex items-center gap-2 rounded-t-lg px-3 py-2.5 text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <Icon className="size-4 shrink-0" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* ── Tasks Tab ── */}
            {activeTab === "tasks" && (
              <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out mt-8 w-full">
                {/* List / Board toggle */}
                <div className="mb-4 flex items-center justify-end gap-1 rounded-lg bg-muted/50 p-0.5">
                  <button
                    onClick={() => setView("list")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      view === "list"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <ListTodo className="size-3.5" />
                    List
                  </button>
                  <button
                    onClick={() => setView("board")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      view === "board"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Columns3 className="size-3.5" />
                    Board
                  </button>
                </div>

                {view === "list" ? (
                  <TasksSection
                    workspaceId={workspaceId!}
                    projectId={projectId!}
                    isOwner={workspace?.role === "OWNER"}
                  />
                ) : (
                  <KanbanBoard
                    workspaceId={workspaceId!}
                    projectId={projectId!}
                    isOwner={workspace?.role === "OWNER"}
                  />
                )}
              </div>
            )}

            {/* ── Members Tab ── */}
            {activeTab === "members" && (
              <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out mt-8 w-full">
                <ProjectMembersSection
                  workspaceId={workspaceId!}
                  projectId={projectId!}
                  isOwner={workspace?.role === "OWNER"}
                />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default ProjectDetailPage;
