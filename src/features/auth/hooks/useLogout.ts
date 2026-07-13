import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { logout } from "@/features/auth/api/auth.api";

/**
 * Hook that provides a logout action.
 *
 * Calls POST /auth/logout. On success, shows a toast, clears all
 * TanStack Query cache, sets a localStorage flag so other tabs
 * detect the logout and redirect, then navigates to /auth/login.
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
      // Broadcast logout to other tabs via localStorage
      localStorage.setItem("tf_logout", Date.now().toString());
      // Clear all cached data so the next user starts fresh
      queryClient.clear();
      navigate("/auth/login", { replace: true });
    },
  });
}
