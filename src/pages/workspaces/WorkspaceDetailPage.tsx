import { useEffect } from "react";
import { ArrowLeft, Building2, Loader2, Pencil, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardNavbar } from "@/pages/dashboard/DashboardNavbar";
import { getWorkspace } from "@/features/workspaces/api/workspace.api";
import {
  updateWorkspaceSchema,
  type UpdateWorkspaceFormData,
} from "@/features/workspaces/schemas/workspace.schemas";

/**
 * Workspace detail page.
 *
 * Shows workspace details and settings.
 */
function WorkspaceDetailPage() {
  const navigate = useNavigate();
  const { workspaceId } = useParams<{ workspaceId: string }>();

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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateWorkspaceFormData>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: { name: "" },
  });

  // Populate the form with workspace data once loaded
  useEffect(() => {
    if (workspace) {
      reset({ name: workspace.name });
    }
  }, [workspace, reset]);

  const onSubmit = (data: UpdateWorkspaceFormData) => {
    // Next step: updateWorkspace API call will go here
    console.log("Workspace name submitted:", data.name);
  };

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

        {/* ── Workspace name section ── */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                <Pencil className="size-5 text-primary" />
              </div>
              <div>
                <CardTitle>Workspace name</CardTitle>
                <CardDescription>
                  Change the name of this workspace
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <Label htmlFor="workspace-name">Name</Label>
              <Input
                id="workspace-name"
                placeholder="Workspace name"
                aria-invalid={!!errors.name}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.name.message}
                </p>
              )}
              <div className="flex justify-end">
                <Button type="submit" className="cursor-pointer">
                  Save changes
                </Button>
              </div>
              <p className="text-muted-foreground text-xs">
                Name must be between 2 and 100 characters.
              </p>
            </form>
          </CardContent>
        </Card>

        {/* ── Danger zone ── */}
        <Card className="mt-6 border-destructive/20">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
                <Trash2 className="size-5 text-destructive" />
              </div>
              <div>
                <CardTitle className="text-destructive">
                  Danger zone
                </CardTitle>
                <CardDescription>
                  Irreversible actions for this workspace
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4 text-sm leading-relaxed">
              Deleting this workspace will permanently remove all projects,
              tasks, and data. Only workspace owners can delete a workspace.
            </p>
            <div className="flex justify-end">
              <Button
                variant="destructive"
                disabled
                className="cursor-not-allowed opacity-50"
              >
                <Trash2 className="mr-2 size-4" />
                Delete workspace
              </Button>
            </div>
          </CardContent>
        </Card>

      </main>
    </div>
  );
}

export default WorkspaceDetailPage;
