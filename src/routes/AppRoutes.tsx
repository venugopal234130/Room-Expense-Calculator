import { Navigate, Route, Routes } from "react-router";
import { DashboardPage } from "../pages/DashboardPage.tsx";
import { LoginPage } from "../pages/LoginPage.tsx";
import { NotFoundPage } from "../pages/NotFoundPage.tsx";
import { VerifyOtpPage } from "../pages/VerifyOtpPage.tsx";
import { GuestRoute } from "./GuestRoute.tsx";
import { ProtectedRoute } from "./ProtectedRoute.tsx";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
