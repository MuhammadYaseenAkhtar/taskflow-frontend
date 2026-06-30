import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProject } from "@/features/projects/api/project.api";
import { ApiError } from "@/lib/api-error";
import {
  createProjectSchema,
  type CreateProjectFormData,
} from "@/features/projects/schemas/project.schemas";

export function CreateProjectDialog({
  workspaceId,
}: {
  workspaceId: string;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateProjectFormData>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: "", description: "" },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (data: CreateProjectFormData) =>
      createProject(workspaceId, {
        name: data.name,
        ...(data.description ? { description: data.description } : {}),
      }),
    onSuccess: () => {
      toast.success("Project created!");
      queryClient.invalidateQueries({ queryKey: ["projects", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "dashboard"],
      });
      reset();
      setOpen(false);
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

  const onSubmit = (data: CreateProjectFormData) => {
    mutate(data);
  };

  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    if (!open) reset();
  };

  return (
    <>
      <Button
        variant="default"
        size="sm"
        onClick={() => setOpen(true)}
        className="cursor-pointer"
      >
        <Plus className="size-4" />
        New project
      </Button>

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Create project</AlertDialogTitle>
            <AlertDialogDescription>
              Add a new project to this workspace.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="project-name">Name</Label>
                <Input
                  id="project-name"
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
                <Label htmlFor="project-description">
                  Description <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="project-description"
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
              <AlertDialogCancel className="cursor-pointer" type="button">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                disabled={isSubmitting || isPending}
                className="cursor-pointer"
              >
                {isSubmitting || isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Creating…
                  </>
                ) : (
                  "Create"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
