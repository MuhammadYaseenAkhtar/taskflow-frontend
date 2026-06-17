import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/features/auth/api/auth.api";
import { ApiError } from "@/lib/api-error";

/**
 * Hook that checks if a user is authenticated and returns their profile.
 *
 * Calls GET /me. If the request succeeds, the user is authenticated.
 * A 401 response simply means "not logged in" — not an error to surface.
 *
 * Returns { user, isLoading, isAuthenticated, error }
 */
export function useAuth() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getMe,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const isAuthenticated = !!data;

  return {
    user: data ?? null,
    isLoading,
    isAuthenticated,
    error: error instanceof ApiError && error.status === 401 ? null : error,
  };
}
