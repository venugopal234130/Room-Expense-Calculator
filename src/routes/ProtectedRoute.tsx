import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth.ts";

export function ProtectedRoute() {
  const { authenticated } = useAuth();
  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
