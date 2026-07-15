import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, Building2, Calendar, ChartPie, FolderOpen, Kanban, Layers, LayoutDashboard, Loader2, Pencil, Settings, Trash2, Users } from "lucide-react";
import { MembersSection } from "@/features/members/components/MembersSection";
import { InviteSection } from "@/features/invites/components/InviteSection";
import { CreateProjectDialog } from "@/features/projects/components/CreateProjectDialog";
import { deleteProject, getProjects, updateProject } from "@/features/projects/api/project.api";
import type { DashboardTaskItem } from "@/features/dashboard/api/dashboard.api";
import { StatCard } from "@/features/dashboard/components/StatCard";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-error";
import {
  updateProjectSchema,
  type UpdateProjectFormData,
} from "@/features/projects/schemas/project.schemas";
import { useWorkspaceStore } from "@/store/workspace";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { useWorkspaceDashboard } from "@/features/dashboard/hooks/useWorkspaceDashboard";
import { TaskStatusDonut } from "@/features/dashboard/components/TaskStatusDonut";
import { TaskStatusBar } from "@/features/dashboard/components/TaskStatusBar";
import {
  deleteWorkspace,
  getWorkspace,
  updateWorkspace,
} from "@/features/workspaces/api/workspace.api";
import {
  updateWorkspaceSchema,
  type UpdateWorkspaceFormData,
} from "@/features/workspaces/schemas/workspace.schemas";

const STATUS_STYLES: Record<string, string> = {
  TODO: "bg-muted text-muted-foreground",
  IN_PROGRESS:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  DONE: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-muted text-muted-foreground line-through",
};

/** Tab configuration for the workspace detail page. */
const TABS = [
  { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
  { id: "projects" as const, label: "Projects", icon: Kanban },
  { id: "members" as const, label: "Members", icon: Users },
  { id: "settings" as const, label: "Settings", icon: Settings },
];

const PRIORITY_STYLES: Record<string, string> = {
  URGENT: "text-destructive font-semibold",
  HIGH: "text-orange-500 dark:text-orange-400 font-medium",
  MEDIUM: "text-foreground",
  LOW: "text-muted-foreground",
};

function TaskRow({ task }: { task: DashboardTaskItem }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/10 transition-shadow duration-200 hover:ring-foreground/20 sm:px-5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{task.title}</p>
        <p className="text-muted-foreground mt-0.5 text-xs">
          {task.projectName}
        </p>
      </div>

      <div className="ml-4 flex shrink-0 items-center gap-2">
        {task.dueDate && (
          <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
            <Calendar className="size-3" />
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}

        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[task.status] ?? "bg-muted text-muted-foreground"}`}
        >
          {task.status.replace("_", " ")}
        </span>

        <span
          className={`inline-flex items-center gap-1 text-xs ${PRIORITY_STYLES[task.priority] ?? "text-muted-foreground"}`}
        >
          {task.priority.charAt(0) + task.priority.slice(1).toLowerCase()}
        </span>
      </div>
    </div>
  );
}

/**
 * Writable workspace name card extracted as a separate component
 * so it can be keyed on workspaceId. When the key changes, React
 * unmounts the old form (discarding stale RHF state) and mounts
 * a fresh one with the correct default value.
 */
function WorkspaceNameForm({
  workspaceId,
  name,
  isOwner,
}: {
  workspaceId: string;
  name: string;
  isOwner: boolean;
}) {
  const [dirtySinceSave, setDirtySinceSave] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<UpdateWorkspaceFormData>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: { name },
  });

  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: (newName: string) => updateWorkspace(workspaceId, newName),
    onSuccess: () => {
      toast.success("Workspace name updated!");
      setDirtySinceSave(false);
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (fe.path === "name") {
              setError("name", { message: fe.message });
              return;
            }
          }
        }
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const onSubmit = (data: UpdateWorkspaceFormData) => {
    mutate(data.name);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
            <Pencil className="size-5 text-primary" />
          </div>
          <div>
            <CardTitle>Workspace name</CardTitle>
            <CardDescription>
              {isOwner
                ? "Change the name of this workspace"
                : "You don't have permission to edit this workspace"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isOwner ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <Label htmlFor="workspace-name">Name</Label>
            <Input
              id="workspace-name"
              placeholder="Workspace name"
              aria-invalid={!!errors.name}
              {...register("name", {
                onChange: () => setDirtySinceSave(true),
              })}
            />
            {errors.name && (
              <p className="text-[0.8rem] font-medium text-destructive">
                {errors.name.message}
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" disabled={isPending || !dirtySinceSave} className="cursor-pointer">
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              Name must be between 2 and 100 characters.
            </p>
          </form>
        ) : (
          <div className="text-sm">
            <p className="font-medium">{name}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Delete workspace confirmation dialog.
 *
 * Opens an AlertDialog when the user clicks the delete button.
 * On confirm, calls the delete API, navigates to the dashboard,
 * clears the active workspace, and shows feedback.
 */
function DeleteWorkspaceDialog({
  workspaceId,
  workspaceName,
  isOwner,
}: {
  workspaceId: string;
  workspaceName: string;
  isOwner: boolean;
}) {
  const navigate = useNavigate();
  const setActiveId = useWorkspaceStore((s) => s.setActiveId);
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteWorkspace(workspaceId),
    onSuccess: () => {
      toast.success("Workspace deleted successfully!");
      setActiveId(null);
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      navigate("/dashboard");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  return (
    <Card className="mt-6 border-destructive/20">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
            <Trash2 className="size-5 text-destructive" />
          </div>
          <div>
            <CardTitle className="text-destructive">Danger zone</CardTitle>
            <CardDescription>
              {isOwner
                ? "Irreversible actions for this workspace"
                : "Only workspace owners can delete this workspace"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isOwner ? (
          <>
            <p className="text-muted-foreground mb-4 text-sm leading-relaxed">
              Deleting this workspace will permanently remove all projects,
              tasks, and data. Only workspace owners can delete a workspace.
            </p>
            <div className="flex justify-end">
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      variant="destructive"
                      className="cursor-pointer"
                    >
                      <Trash2 className="mr-2 size-4" />
                      Delete workspace
                    </Button>
                  }
                />
                <AlertDialogContent size="sm">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete workspace</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete <strong>{workspaceName}</strong>?
                      This action cannot be undone and will permanently remove
                      all associated projects, tasks, and data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      disabled={isPending}
                      onClick={() => mutate()}
                      className="cursor-pointer"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Deleting…
                        </>
                      ) : (
                        "Delete"
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            You must be the workspace owner to perform destructive actions.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Edit project dialog with inline form validation and mutation.
 * Extracted as a separate component so each dialog instance has
 * its own react-hook-form state via the component lifecycle.
 */
function EditProjectDialog({
  workspaceId,
  project,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  project: {
    id: string;
    name: string;
    description: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<UpdateProjectFormData>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: { name: project.name, description: project.description ?? "" },
  });

  // Sync the form with the latest project data every time the dialog opens.
  // Without this, the form keeps stale defaultValues from mount time.
  useEffect(() => {
    if (open) {
      reset({ name: project.name, description: project.description ?? "" });
    }
  }, [open, project.name, project.description, reset]);

  const { mutate, isPending } = useMutation({
    mutationFn: (data: UpdateProjectFormData) =>
      updateProject(workspaceId, project.id, {
        name: data.name,
        description: data.description ?? "",
      }),
    onSuccess: () => {
      toast.success("Project updated!");
      queryClient.invalidateQueries({ queryKey: ["projects", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "dashboard"],
      });
      reset();
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (fe.path === "name") {
              setError("name", { message: fe.message });
            } else if (fe.path === "description") {
              setError("description", { message: fe.message });
            }
          }
        } else {
          toast.error(err.message);
        }
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const onSubmit = (data: UpdateProjectFormData) => {
    mutate(data);
  };

  const handleOpenChange = (open: boolean) => {
    onOpenChange(open);
    if (!open) reset();
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <button
            title="Edit project"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary cursor-pointer"
          >
            <Pencil className="size-4" />
          </button>
        }
      />
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Edit project</AlertDialogTitle>
          <AlertDialogDescription>
            Update the project name or description.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-project-name">Name</Label>
              <Input
                id="edit-project-name"
                placeholder="Project name"
                aria-invalid={!!errors.name}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-project-description">
                Description{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="edit-project-description"
                placeholder="Brief description of the project"
                aria-invalid={!!errors.description}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
          </div>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              disabled={isSubmitting || isPending}
              className="cursor-pointer"
            >
              {isSubmitting || isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save changes"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ProjectsList({ workspaceId, isOwner }: { workspaceId: string; isOwner: boolean }) {
  const { data: projects, isLoading } = useQuery({
    queryKey: ["projects", workspaceId],
    queryFn: () => getProjects(workspaceId),
  });

  const [deleteDialogOpen, setDeleteDialogOpen] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { mutate: handleDelete, isPending: isDeleting } = useMutation({
    mutationFn: (projectId: string) => deleteProject(workspaceId, projectId),
    onSuccess: () => {
      toast.success("Project deleted!");
      queryClient.invalidateQueries({ queryKey: ["projects", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "dashboard"],
      });
      setDeleteDialogOpen(null);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const projectCount = projects?.length ?? 0;

  return (
    <div className="w-full">
      {/* ── Heading ── */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Kanban className="size-4 text-muted-foreground" />
          Projects
          {!isLoading && (
            <span className="text-muted-foreground text-xs font-normal tabular-nums">
              ({projectCount})
            </span>
          )}
        </h2>
        {isOwner && <CreateProjectDialog workspaceId={workspaceId} />}
      </div>

      {/* ── Loading ── */}
      {isLoading && (
        <div className="space-y-3">
          <div className="h-16 animate-pulse rounded-xl bg-muted" />
          <div className="h-16 animate-pulse rounded-xl bg-muted" />
          <div className="h-16 animate-pulse rounded-xl bg-muted" />
        </div>
      )}

      {/* ── Empty ── */}
      {!isLoading && (!projects || projects.length === 0) && (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-8 text-center">
          <Kanban className="size-10 text-muted-foreground/50" />
          <div>
            <p className="text-sm font-medium text-foreground">
              No projects yet
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Create your first project to start organizing tasks.
            </p>
          </div>
        </div>
      )}

      {/* ── List ── */}
      {!isLoading && projects && projects.length > 0 && (
        <div className="space-y-2">
          {[...projects]
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )
            .map((project) => (
              <div
                key={project.id}
                className="flex items-center justify-between rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/10 transition-shadow duration-200 hover:ring-foreground/20 sm:px-5"
              >
                <Link
                  to={`/workspaces/${workspaceId}/projects/${project.id}`}
                  className="min-w-0 flex-1"
                >
                  <p className="truncate text-sm font-medium">
                    {project.name}
                  </p>
                  {project.description && (
                    <p className="text-muted-foreground mt-0.5 truncate text-xs">
                      {project.description}
                    </p>
                  )}
                </Link>

                {isOwner && (
                  <>
                    {/* ── Edit dialog ── */}
                    <EditProjectDialog
                      workspaceId={workspaceId}
                      project={project}
                      open={editDialogOpen === project.id}
                      onOpenChange={(open) =>
                        setEditDialogOpen(open ? project.id : null)
                      }
                    />

                    {/* ── Delete button ── */}
                    <AlertDialog
                      open={deleteDialogOpen === project.id}
                      onOpenChange={(open) =>
                        setDeleteDialogOpen(open ? project.id : null)
                      }
                    >
                      <AlertDialogTrigger
                        render={
                          <button
                            title="Delete project"
                            className="ml-3 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        }
                      />
                      <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete project</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete{" "}
                            <strong>{project.name}</strong>?
                            This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel type="button">
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={() => handleDelete(project.id)}
                            className="cursor-pointer"
                          >
                            {isDeleting ? (
                              <>
                                <Loader2 className="size-4 animate-spin" />
                                Deleting…
                              </>
                            ) : (
                              "Delete"
                            )}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function WorkspaceDetailPage() {
  const navigate = useNavigate();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const activeId = useWorkspaceStore((s) => s.activeId);
  const setActiveId = useWorkspaceStore((s) => s.setActiveId);

  // Sync the URL workspace ID to the Zustand store during render
  // (not in an effect) so the navbar shows the correct workspace
  // name immediately — no flash of "No workspace" on page refresh.
  if (workspaceId && activeId !== workspaceId) {
    setActiveId(workspaceId);
  }

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab = TABS.some((t) => t.id === rawTab)
    ? (rawTab as "overview" | "projects" | "members" | "settings")
    : "overview";

  const {
    data: workspace,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["workspaces", workspaceId],
    queryFn: () => getWorkspace(workspaceId!),
    enabled: !!workspaceId,
  });

  const { data: dashboard, isLoading: isDashboardLoading } =
    useWorkspaceDashboard(workspaceId);

  if (isLoading) {
    return (
      <div className="flex min-h-svh flex-col">
        <DashboardNavbar />
        <main className="flex flex-1 items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading workspace…
          </div>
        </main>
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <div className="flex min-h-svh flex-col">
        <DashboardNavbar />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-destructive">
              {error instanceof ApiError && error.status === 404
                ? "Workspace not found"
                : error instanceof ApiError && error.status === 422
                  ? "Invalid workspace ID"
                  : error instanceof Error
                    ? error.message
                    : "Failed to load workspace"}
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
        </main>
      </div>
    );
  }

  // Format created date
  const createdDate = new Date(workspace.createdAt).toLocaleDateString(
    "en-US",
    { month: "long", day: "numeric", year: "numeric" },
  );

  const totalTasks = dashboard?.summary
    ? Object.values(dashboard.summary.taskCounts).reduce((sum, c) => sum + c, 0)
    : null;

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6 sm:py-10 lg:max-w-4xl">
        {/* ── Back link ── */}
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          Back to Dashboard
        </button>

        {/* ── Workspace header ── */}
        <div className="mb-8 flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 shrink-0">
              <Building2 className="size-6 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                {workspace.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {workspace.role}
                </span>
                <span className="text-muted-foreground text-xs">
                  Created {createdDate}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Tab bar ── */}
        <div className="mb-8 border-b border-border overflow-x-auto">
          <nav className="flex min-w-max gap-1" aria-label="Workspace tabs">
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

        {/* ── Overview Tab ── */}
        {activeTab === "overview" && (
          <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out">
            {/* ── Summary stats ── */}
            <div className="mb-10 w-full">
              <div className="rounded-xl bg-muted/30 p-4 ring-1 ring-foreground/5 sm:p-5">
                {isDashboardLoading ? (
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="h-20 animate-pulse rounded-xl bg-muted" />
                    <div className="h-20 animate-pulse rounded-xl bg-muted" />
                    <div className="h-20 animate-pulse rounded-xl bg-muted" />
                    <div className="h-20 animate-pulse rounded-xl bg-muted" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <StatCard
                      icon={<Layers className="size-5" />}
                      value={dashboard?.summary.totalProjects ?? "—"}
                      label="Projects"
                    />
                    <StatCard
                      icon={<Users className="size-5" />}
                      value={dashboard?.summary.totalMembers ?? "—"}
                      label="Members"
                    />
                    <StatCard
                      icon={<FolderOpen className="size-5" />}
                      value={totalTasks ?? "—"}
                      label="Total tasks"
                    />
                    <StatCard
                      icon={<AlertTriangle className="size-5" />}
                      value={dashboard?.summary.overdueTasks ?? "—"}
                      label="Overdue"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* ── Recent tasks ── */}
            {/* ── Task status charts (donut + bar, side by side) ── */}
            <div className="mb-10 grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl bg-muted/30 p-4 ring-1 ring-foreground/5 sm:p-5">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ChartPie className="size-4 text-muted-foreground" />
                  Tasks by status
                </h2>
                {isDashboardLoading ? (
                  <div className="flex justify-center py-10">
                    <div className="size-40 animate-pulse rounded-full bg-muted" />
                  </div>
                ) : dashboard?.summary.taskCounts &&
                  Object.values(dashboard.summary.taskCounts).some((v) => v > 0) ? (
                  <TaskStatusDonut taskCounts={dashboard.summary.taskCounts} />
                ) : (
                  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
                    <ChartPie className="size-8 text-muted-foreground/50" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No data yet
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        Task status data will appear here once tasks are created.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-muted/30 p-4 ring-1 ring-foreground/5 sm:p-5">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <LayoutDashboard className="size-4 text-muted-foreground" />
                  Task distribution
                </h2>
                {isDashboardLoading ? (
                  <div className="flex justify-center py-10">
                    <div className="h-40 animate-pulse rounded-xl bg-muted" />
                  </div>
                ) : dashboard?.summary.taskCounts &&
                  Object.values(dashboard.summary.taskCounts).some((v) => v > 0) ? (
                  <TaskStatusBar taskCounts={dashboard.summary.taskCounts} />
                ) : (
                  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
                    <LayoutDashboard className="size-8 text-muted-foreground/50" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No data yet
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        Task distribution data will appear here once tasks are created.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Recent tasks ── */}
            <div className="mb-10 w-full">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                <FolderOpen className="size-4 text-muted-foreground" />
                Recent tasks
              </h2>

              {isDashboardLoading ? (
                <div className="space-y-3">
                  <div className="h-14 animate-pulse rounded-xl bg-muted" />
                  <div className="h-14 animate-pulse rounded-xl bg-muted" />
                  <div className="h-14 animate-pulse rounded-xl bg-muted" />
                </div>
              ) : dashboard?.recentTasks && dashboard.recentTasks.length > 0 ? (
                <div className="space-y-2">
                  {dashboard.recentTasks.map((task: DashboardTaskItem) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-8 text-center">
                  <FolderOpen className="size-10 text-muted-foreground/50" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      No tasks yet
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      Tasks will appear here once you start working in this workspace.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Projects Tab ── */}
        {activeTab === "projects" && (
          <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out w-full">
            <ProjectsList workspaceId={workspaceId!} isOwner={workspace.role === "OWNER"} />
          </div>
        )}

        {/* ── Members Tab ── */}
        {activeTab === "members" && (
          <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out w-full space-y-8">
            <MembersSection
              workspaceId={workspaceId!}
              isOwner={workspace.role === "OWNER"}
            />
            <InviteSection
              workspaceId={workspaceId!}
              isOwner={workspace.role === "OWNER"}
            />
          </div>
        )}

        {/* ── Settings Tab ── */}
        {activeTab === "settings" && (
          <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 ease-out w-full">
            {/* ── Workspace name section ── */}
            <WorkspaceNameForm
              key={workspaceId}
              workspaceId={workspaceId!}
              name={workspace.name}
              isOwner={workspace.role === "OWNER"}
            />

            {/* ── Danger zone ── */}
            <DeleteWorkspaceDialog
              workspaceId={workspaceId!}
              workspaceName={workspace.name}
              isOwner={workspace.role === "OWNER"}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default WorkspaceDetailPage;
