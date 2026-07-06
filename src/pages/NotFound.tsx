import { Link } from "react-router";
import { ArrowLeft, FileQuestion } from "lucide-react";

/**
 * 404 catch-all page.
 *
 * Shown when the user navigates to a route that doesn't exist.
 */
function NotFoundPage() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out flex min-h-svh flex-col items-center justify-center gap-5 p-8 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-muted">
        <FileQuestion className="size-8 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <h1 className="text-4xl font-bold tracking-tight">404</h1>
        <p className="text-muted-foreground text-sm">
          The page you're looking for doesn't exist.
        </p>
      </div>
      <Link
        to="/auth/login"
        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
      >
        <ArrowLeft className="size-4" />
        Go home
      </Link>
    </div>
  );
}

export default NotFoundPage;
