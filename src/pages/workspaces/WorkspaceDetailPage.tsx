import { useEffect, useState } from "react";
import { ArrowLeft, Building2, Loader2, Pencil, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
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
import { useWorkspaceStore } from "@/store/workspace";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import {
  deleteWorkspace,
  getWorkspace,
  updateWorkspace,
} from "@/features/workspaces/api/workspace.api";
import {
  updateWorkspaceSchema,
  type UpdateWorkspaceFormData,
} from "@/features/workspaces/schemas/workspace.schemas";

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

function WorkspaceDetailPage() {
  const navigate = useNavigate();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const setActiveId = useWorkspaceStore((s) => s.setActiveId);

  // Sync the URL workspace ID to the Zustand store so the navbar
  // dropdown shows the correct workspace on page refresh.
  useEffect(() => {
    if (workspaceId) {
      setActiveId(workspaceId);
    }
  }, [workspaceId, setActiveId]);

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
              {error instanceof Error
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

  return (
    <div className="flex min-h-svh flex-col">
      <DashboardNavbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-10">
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
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
              <Building2 className="size-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {workspace.name}
              </h1>
              <div className="mt-1 flex items-center gap-2">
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

        {/* ── Workspace name section (keyed to force remount on workspace switch) ── */}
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
      </main>
    </div>
  );
}

export default WorkspaceDetailPage;
