import { Toaster } from "sonner";
import AppRouter from "@/router/AppRouter";

function App() {
  return (
    <>
      <AppRouter />
      <Toaster
        richColors
        closeButton
        position="top-right"
        toastOptions={{
          duration: 4000,
        }}
      />
    </>
  );
}

export default App;
