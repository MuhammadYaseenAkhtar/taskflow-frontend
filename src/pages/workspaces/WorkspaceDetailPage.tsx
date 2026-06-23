import { ArrowLeft, Building2, Pencil, Trash2 } from "lucide-react";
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

const WORKSPACE_ROLE = "OWNER";

/**
 * Workspace detail page.
 *
 * Shows workspace details and settings.
 * Currently a UI skeleton — API integration coming next.
 */
function WorkspaceDetailPage() {
  const navigate = useNavigate();
  const { workspaceId } = useParams<{ workspaceId: string }>();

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
                My Workspace
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {WORKSPACE_ROLE}
                </span>
                <span className="text-muted-foreground text-xs">
                  Created Jan 1, 2024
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
            <div className="space-y-3">
              <Label htmlFor="workspace-name">Name</Label>
              <Input
                id="workspace-name"
                defaultValue="My Workspace"
                placeholder="Workspace name"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  disabled
                  className="cursor-not-allowed opacity-50"
                >
                  Save changes
                </Button>
              </div>
              <p className="text-muted-foreground text-xs">
                Name must be between 2 and 100 characters.
              </p>
            </div>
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

        {/* ── Workspace ID (hidden helper) ── */}
        {workspaceId && (
          <p className="text-muted-foreground/40 mt-8 text-center text-[0.7rem]">
            ID: {workspaceId}
          </p>
        )}
      </main>
    </div>
  );
}

export default WorkspaceDetailPage;
