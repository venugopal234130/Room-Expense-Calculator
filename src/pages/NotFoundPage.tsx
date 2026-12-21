import { Link } from "react-router";
import { AuthLayout } from "../components/auth/AuthLayout.tsx";

export function NotFoundPage() {
  return (
    <AuthLayout>
      <div className="rounded-[28px] border border-black/5 bg-white px-6 py-8 shadow-[0_24px_80px_-40px_rgba(16,33,30,0.55)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">This page is not available</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The address does not match a sign-in or account screen.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-2xl bg-harbor px-5 text-sm font-semibold text-white"
        >
          Go to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
