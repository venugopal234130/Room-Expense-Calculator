import { KeyRound } from "lucide-react";
import { formatSessionRemaining, formatTimestamp, type JwtClaims } from "../../utils/jwt.ts";

type SessionCardProps = {
  tokenType: string;
  claims: JwtClaims | null;
  remainingMs: number | null;
};

export function SessionCard({ tokenType, claims, remainingMs }: SessionCardProps) {
  return (
    <section className="rounded-3xl border border-black/5 bg-white p-6 shadow-[0_18px_50px_-36px_rgba(16,33,30,0.45)]">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-800">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Session</h2>
          <p className="text-sm text-slate-500">How long this sign-in stays active</p>
        </div>
      </div>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Status</dt>
          <dd className="mt-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Authenticated
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            Token type
          </dt>
          <dd className="mt-2 text-sm font-medium">{tokenType || "Bearer"}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            Issued
          </dt>
          <dd className="mt-2 text-sm font-medium">
            {claims?.iat ? formatTimestamp(claims.iat) : "Not included in this token"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            Expires
          </dt>
          <dd className="mt-2 text-sm font-medium">
            {claims?.exp ? formatTimestamp(claims.exp) : "Expiration is not available for this session."}
          </dd>
        </div>
      </dl>
      <p className="mt-5 rounded-2xl bg-stone-50 px-4 py-3 text-sm text-slate-600">
        {remainingMs === null
          ? "This token does not include an expiration claim."
          : `Time remaining ${formatSessionRemaining(remainingMs)}. The token itself is not shown.`}
      </p>
    </section>
  );
}
