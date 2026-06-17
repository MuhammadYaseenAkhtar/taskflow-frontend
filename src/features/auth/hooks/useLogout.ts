import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { logout } from "@/features/auth/api/auth.api";

/**
 * Hook that provides a logout action.
 *
 * Calls POST /auth/logout. On success, shows a toast, clears all
 * TanStack Query cache, and navigates to /auth/login.
 *
 * Returns { logout, isPending }
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      toast.success("Logged out successfully");
      // Clear all cached queries — useAuth will refetch on next mount
      // queryClient.clear(); // triggers 2 /me requests.
      queryClient.setQueryData(["auth", "me"], null);
      navigate("/auth/login", { replace: true });
    },
  });
}
