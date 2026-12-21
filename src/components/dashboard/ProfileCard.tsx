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
    <section className="rounded-3xl border border-black/5 bg-white p-6 shadow-[0_18px_50px_-36px_rgba(16,33,30,0.45)]">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-foam text-harbor">
          <Smartphone className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Profile</h2>
          <p className="text-sm text-slate-500">Your authenticated account</p>
        </div>
      </div>
      {loading ? (
        <div className="mt-6 space-y-3" aria-live="polite">
          <div className="h-4 w-32 animate-pulse rounded bg-stone-100" />
          <div className="h-8 w-56 animate-pulse rounded bg-stone-100" />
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
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Mobile number
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">
              {displayNumber ? formatPhoneDisplay(displayNumber) : "Not available"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Service message
            </dt>
            <dd className="mt-1 text-sm text-slate-700">
              {profile?.message ?? "Profile details will appear after the account request completes."}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
