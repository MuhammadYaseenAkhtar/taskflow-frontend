import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import AppRouter from "@/router/AppRouter";

/**
 * Listen for logout events broadcast from other tabs via localStorage.
 * When detected, clear all cached data and redirect to login.
 */
function useCrossTabLogout() {
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "tf_logout") {
        // Clean up the signal so the next logout broadcasts fresh
        localStorage.removeItem("tf_logout");
        queryClient.clear();
        // Avoid a full-page reload if the user is already on an auth page
        const path = window.location.pathname;
        if (path !== "/auth/login" && path !== "/auth/register") {
          window.location.href = "/auth/login";
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);
}

function App() {
  const [toastPosition, setToastPosition] = useState<"top-center" | "bottom-right">(
    () => window.innerWidth >= 768 ? "top-center" : "bottom-right",
  );

  useCrossTabLogout();

  useEffect(() => {
    const updatePosition = () => {
      setToastPosition(window.innerWidth >= 768 ? "top-center" : "bottom-right");
    };
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, []);

  return (
    <ErrorBoundary>
      <AppRouter />
      <Toaster
        richColors
        closeButton
        position={toastPosition}
        toastOptions={{
          duration: 4000,
        }}
      />
    </ErrorBoundary>
  );
}

export default App;
