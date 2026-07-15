import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api-error";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Don't retry on 4xx client errors (bad request, not found, etc.)
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }
        // Retry up to 3 times for 5xx or network errors
        return failureCount < 3;
      },
      // Don't refetch queries when the user switches back to this tab.
      // Auth pages (login/register) check getMe which always returns 401
      // for unauthenticated users — no need to re-fire that on every focus.
      refetchOnWindowFocus: false,
    },
  },
});
