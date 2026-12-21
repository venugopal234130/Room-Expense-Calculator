import { BrowserRouter } from "react-router";
import { ErrorBoundary } from "./components/common/ErrorBoundary.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";
import { AppRoutes } from "./routes/AppRoutes.tsx";

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
