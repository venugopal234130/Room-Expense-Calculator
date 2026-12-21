import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { Spinner } from "../components/common/Spinner.tsx";
import { LoginPage } from "../pages/LoginPage.tsx";
import { GuestRoute } from "./GuestRoute.tsx";
import { ProtectedRoute } from "./ProtectedRoute.tsx";

const VerifyOtpPage = lazy(() =>
  import("../pages/VerifyOtpPage.tsx").then((m) => ({ default: m.VerifyOtpPage })),
);
const DashboardPage = lazy(() =>
  import("../pages/DashboardPage.tsx").then((m) => ({ default: m.DashboardPage })),
);
const NotFoundPage = lazy(() =>
  import("../pages/NotFoundPage.tsx").then((m) => ({ default: m.NotFoundPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-paper text-harbor">
      <Spinner label="Loading FlatWallet" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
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
    </Suspense>
  );
}
