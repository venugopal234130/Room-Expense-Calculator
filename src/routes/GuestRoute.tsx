import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth.ts";

export function GuestRoute() {
  const { authenticated } = useAuth();
  if (authenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
