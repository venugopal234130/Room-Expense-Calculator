import { Smartphone } from "lucide-react";
import type { UserProfile } from "../../types/profile.types.ts";
import { formatPhoneDisplay } from "../../utils/phoneValidation.ts";
import { Button } from "../common/Button.tsx";

type ProfileCardProps = {
  phoneNumber: string | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
};

export function ProfileCard({ phoneNumber, profile, loading, error, onRetry }: ProfileCardProps) {
  const displayNumber = profile?.phoneNumber ?? phoneNumber;
  return (
    <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-6 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)]">
      <div className="flex items-center gap-3.5">
        <span className="flex size-11 items-center justify-center rounded-2xl border border-teal-200/70 bg-foam text-harbor">
          <Smartphone className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">Profile</h2>
          <p className="text-sm text-slate-500">Your authenticated account</p>
        </div>
      </div>
      {loading ? (
        <div className="mt-6 space-y-3" aria-live="polite">
          <div className="h-3.5 w-28 animate-pulse rounded-full bg-stone-100" />
          <div className="h-8 w-52 animate-pulse rounded-xl bg-stone-100" />
          <p className="text-sm text-slate-500">Loading your profile…</p>
        </div>
      ) : null}
      {!loading && error ? (
        <div className="mt-6">
          <p className="text-sm text-rose-700">{error}</p>
          <Button variant="secondary" className="mt-4 max-w-xs" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
      {!loading && !error ? (
        <dl className="mt-6 space-y-4">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Mobile number
            </dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight text-ink tabular-nums">
              {displayNumber ? formatPhoneDisplay(displayNumber) : "Not available"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Service message
            </dt>
            <dd className="mt-1 rounded-2xl border border-slate-900/[0.05] bg-stone-50/80 px-3.5 py-2.5 text-sm text-slate-700">
              {profile?.message ?? "Profile details will appear after the account request completes."}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
