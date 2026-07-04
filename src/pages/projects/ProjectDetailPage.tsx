import { ArrowLeft, Building2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-error";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { getProject } from "@/features/projects/api/project.api";
import { ProjectMembersSection } from "@/features/projectMembers/components/ProjectMembersSection";
import { getWorkspace } from "@/features/workspaces/api/workspace.api";

function ProjectDetailPage() {
  const navigate = useNavigate();
  const { workspaceId, projectId } = useParams<{
    workspaceId: string;
    projectId: string;
  }>();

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

            <div className="mt-10">
              <ProjectMembersSection
                workspaceId={workspaceId!}
                projectId={projectId!}
                isOwner={workspace?.role === "OWNER"}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default ProjectDetailPage;
