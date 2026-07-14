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
import { createWorkspace } from "@/features/workspaces/api/workspace.api";
import { ApiError } from "@/lib/api-error";
import {
  createWorkspaceSchema,
  type CreateWorkspaceFormData,
} from "@/features/workspaces/schemas/workspace.schemas";

interface CreateWorkspaceDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CreateWorkspaceDialog({ open: openProp, onOpenChange }: CreateWorkspaceDialogProps = {}) {
  const isControlled = openProp !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? openProp : internalOpen;
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateWorkspaceFormData>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: "" },
  });

  const setOpen = (newOpen: boolean) => {
    if (!isControlled) {
      setInternalOpen(newOpen);
    }
    onOpenChange?.(newOpen);
  };

  const { mutate, isPending } = useMutation({
    mutationFn: createWorkspace,
    onSuccess: () => {
      toast.success("Workspace created!");
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      reset();
      setOpen(false);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError("name", { message: "A workspace with this name already exists" });
        } else if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          for (const fe of fieldErrors) {
            if (fe.path === "name") {
              setError("name", { message: fe.message });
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

  const onSubmit = (data: CreateWorkspaceFormData) => {
    mutate(data.name);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) reset();
  };

  return (
    <>
      {!isControlled && (
        <Button
          variant="default"
          size="sm"
          onClick={() => setInternalOpen(true)}
          className="cursor-pointer"
        >
          <Plus className="size-4" />
          New workspace
        </Button>
      )}

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Create workspace</AlertDialogTitle>
            <AlertDialogDescription>
              Enter a name for your new workspace.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="workspace-name">Name</Label>
              <Input
                id="workspace-name"
                placeholder="My workspace"
                aria-invalid={!!errors.name}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.name.message}
                </p>
              )}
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
