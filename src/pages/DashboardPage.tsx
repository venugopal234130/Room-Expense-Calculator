import { ShieldCheck } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { GroupWorkspace } from "../components/dashboard/GroupWorkspace.tsx";
import { ProfileCard } from "../components/dashboard/ProfileCard.tsx";
import { SessionCard } from "../components/dashboard/SessionCard.tsx";
import { DashboardLayout } from "../components/layout/DashboardLayout.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { decodeJwtClaims } from "../utils/jwt.ts";
import { formatPhoneDisplay } from "../utils/phoneValidation.ts";

export function DashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { accessToken, tokenType, phoneNumber, profile, profileStatus, profileError, refreshProfile, logout } =
    useAuth();

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const claims = useMemo(() => (accessToken ? decodeJwtClaims(accessToken) : null), [accessToken]);
  const greetingNumber = profile?.phoneNumber ?? phoneNumber;
  const defaultPaidBy = greetingNumber ? formatPhoneDisplay(greetingNumber) : "You";
  const isAdmin = profile?.role === "ADMIN" || claims?.role === "ADMIN";
  const currentUserId = claims?.userId ?? profile?.id;

  return (
    <DashboardLayout onLogout={logout}>
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#071a17] via-[#0d302a] to-[#0a2320] px-6 py-7 text-white shadow-[0_24px_70px_-38px_rgba(11,31,28,0.65)] sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="absolute -bottom-20 left-1/3 size-56 rounded-full bg-emerald-300/10 blur-3xl" />
        </div>
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100">
                <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Dashboard
              </span>
              {isAdmin ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/30 bg-teal-400/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Admin
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Welcome back
            </h1>
            <p className="mt-2 text-sm leading-6 text-teal-50/75 sm:text-[15px]">
              {greetingNumber
                ? `Signed in with ${formatPhoneDisplay(greetingNumber)} · Manage shared flat bills in one place.`
                : "Your authenticated FlatWallet session is active."}
            </p>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-200/70">
              Workspace
            </p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-white">FlatWallet</p>
          </div>
        </div>
      </section>

      <GroupWorkspace
        defaultPaidBy={defaultPaidBy}
        currentUserId={currentUserId}
        currentPhone={greetingNumber ?? ""}
        isSystemAdmin={isAdmin}
        invitationToken={new URLSearchParams(location.search).get("invite") ?? undefined}
        onInvitationHandled={() => navigate("/dashboard", { replace: true })}
      />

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
        <SessionCard tokenType={tokenType} claims={claims} />
      </div>
      <p className="mt-6 max-w-2xl text-xs leading-5 text-slate-500">
        Your session stays signed in across reloads until the token expires or you log out. Expenses
        and PDF statements are stored securely in PostgreSQL.
      </p>
    </DashboardLayout>
  );
}
