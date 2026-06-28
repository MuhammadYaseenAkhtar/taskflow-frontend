import { Navigate, useSearchParams } from "react-router";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface GuestRouteProps {
  children: React.ReactNode;
}

/**
 * Route guard that redirects authenticated users to the dashboard.
 *
 * Auth pages (login, register) should only be accessible to guests.
 * If the user is already logged in, they are sent to /dashboard instead,
 * or to the ?redirect= URL if one is provided.
 */
export default function GuestRoute({ children }: GuestRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  if (isAuthenticated) {
    const redirect = searchParams.get("redirect");
    return <Navigate to={redirect || "/dashboard"} replace />;
  }

  return <>{children}</>;
}
