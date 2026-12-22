import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../hooks/useAuth.ts";

export function GuestRoute() {
  const { authenticated } = useAuth();
  const location = useLocation();
  if (authenticated) {
    return <Navigate to={`/dashboard${location.search}`} replace />;
  }
  return <Outlet />;
}
