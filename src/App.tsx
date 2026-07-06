import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import AppRouter from "@/router/AppRouter";

function App() {
  const [toastPosition, setToastPosition] = useState<"top-center" | "bottom-right">(
    () => window.innerWidth >= 768 ? "top-center" : "bottom-right",
  );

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
