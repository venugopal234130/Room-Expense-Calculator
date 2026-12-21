import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminPanel } from "../components/dashboard/AdminPanel.tsx";
import { ExpenseSection } from "../components/dashboard/ExpenseSection.tsx";
import { ProfileCard } from "../components/dashboard/ProfileCard.tsx";
import { SessionCard } from "../components/dashboard/SessionCard.tsx";
import { DashboardLayout } from "../components/layout/DashboardLayout.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { decodeJwtClaims } from "../utils/jwt.ts";
import { formatPhoneDisplay } from "../utils/phoneValidation.ts";

export function DashboardPage() {
  const { accessToken, tokenType, phoneNumber, profile, profileStatus, profileError, refreshProfile, logout } =
    useAuth();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const claims = accessToken ? decodeJwtClaims(accessToken) : null;
  const remainingMs = claims?.exp ? claims.exp * 1000 - now : null;
  const greetingNumber = profile?.phoneNumber ?? phoneNumber;
  const defaultPaidBy = greetingNumber ? formatPhoneDisplay(greetingNumber) : "You";
  const isAdmin = profile?.role === "ADMIN" || claims?.role === "ADMIN";

  return (
    <DashboardLayout onLogout={logout}>
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">Dashboard</p>
          {isAdmin ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-harbor">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Admin
            </span>
          ) : null}
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
          {greetingNumber
            ? `You are signed in with ${formatPhoneDisplay(greetingNumber)}.`
            : "Your authenticated session is active."}
        </p>
      </div>

      <ExpenseSection defaultPaidBy={defaultPaidBy} isAdmin={isAdmin} />

      {isAdmin ? <AdminPanel currentPhone={greetingNumber ?? null} /> : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <ProfileCard
          phoneNumber={phoneNumber}
          profile={profile}
          loading={profileStatus === "loading" || profileStatus === "idle"}
          error={profileStatus === "error" ? profileError : null}
          onRetry={() => {
            void refreshProfile();
          }}
        />
        <SessionCard tokenType={tokenType} claims={claims} remainingMs={remainingMs} />
      </div>
      <p className="mt-6 max-w-2xl text-sm leading-6 text-slate-500">
        Your session stays signed in across reloads until the token expires or you log out. Expenses
        and PDF statements are stored in PostgreSQL.
      </p>
    </DashboardLayout>
  );
}
