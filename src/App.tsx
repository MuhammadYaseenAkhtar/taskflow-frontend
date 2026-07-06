import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import AppRouter from "@/router/AppRouter";

function App() {
  return (
    <ErrorBoundary>
      <AppRouter />
      <Toaster
        richColors
        closeButton
        position="bottom-right"
        toastOptions={{
          duration: 4000,
        }}
      />
    </ErrorBoundary>
  );
}

export default App;
