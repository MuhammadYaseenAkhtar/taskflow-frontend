import { useParams, Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Mail, LogIn, Loader2 } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";

function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center px-4">
        <Card className="w-full max-w-sm">
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="flex min-h-svh items-center justify-center px-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
                <Mail className="size-6 text-primary" />
              </div>
              <div>
                <CardTitle>Workspace invitation</CardTitle>
                <CardDescription>
                  You've been invited to join a workspace on TaskFlow
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Accepting this invitation will grant you access to the
              workspace's projects, tasks, and collaboration features. You'll be
              able to view and contribute to shared work immediately.
            </p>

            <Button
              type="button"
              className="w-full cursor-pointer transition-all duration-200 active:scale-[0.98]"
              size="lg"
            >
              Accept invitation
            </Button>

            <p className="text-muted-foreground text-xs">
              This invitation link is valid for 48 hours.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <Mail className="size-6 text-primary" />
            </div>
            <div>
              <CardTitle>Workspace invitation</CardTitle>
              <CardDescription>
                You've been invited to join a workspace on TaskFlow
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground text-sm leading-relaxed">
            You need to be logged in to accept this invitation. Sign in to your
            account to join the workspace and start collaborating.
          </p>

          <Link
            to={`/auth/login?redirect=/invite/${token}`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "w-full cursor-pointer transition-all duration-200 active:scale-[0.98]",
            )}
          >
            <LogIn className="mr-2 size-4" />
            Log in to accept
          </Link>

          <div className="text-center text-sm">
            <p className="text-muted-foreground">
              Don't have an account?{" "}
              <Link
                to="/auth/register"
                className="text-primary underline-offset-4 hover:underline font-medium transition-all hover:opacity-80"
              >
                Sign up
              </Link>
            </p>
          </div>

          <p className="text-muted-foreground text-xs">
            This invitation link is valid for 48 hours.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default AcceptInvitePage;
