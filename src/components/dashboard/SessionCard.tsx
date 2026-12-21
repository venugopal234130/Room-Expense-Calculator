import { KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { formatSessionRemaining, formatTimestamp, type JwtClaims } from "../../utils/jwt.ts";

type SessionCardProps = {
  tokenType: string;
  claims: JwtClaims | null;
};

export function SessionCard({ tokenType, claims }: SessionCardProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!claims?.exp) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [claims?.exp]);

  const remainingMs = claims?.exp ? claims.exp * 1000 - now : null;

  return (
    <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-6 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)]">
      <div className="flex items-center gap-3.5">
        <span className="flex size-11 items-center justify-center rounded-2xl border border-amber-200/70 bg-amber-50 text-amber-700">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">Session</h2>
          <p className="text-sm text-slate-500">How long this sign-in stays active</p>
        </div>
      </div>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Status
          </dt>
          <dd className="mt-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Authenticated
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Token type
          </dt>
          <dd className="mt-2 text-sm font-semibold text-ink">{tokenType || "Bearer"}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Issued
          </dt>
          <dd className="mt-2 text-sm font-medium text-slate-700 tabular-nums">
            {claims?.iat ? formatTimestamp(claims.iat) : "Not included in this token"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Expires
          </dt>
          <dd className="mt-2 text-sm font-medium text-slate-700 tabular-nums">
            {claims?.exp ? formatTimestamp(claims.exp) : "Expiration is not available for this session."}
          </dd>
        </div>
      </dl>
      <p className="mt-5 rounded-2xl border border-slate-900/[0.05] bg-stone-50/80 px-4 py-3 text-sm text-slate-600 tabular-nums">
        {remainingMs === null
          ? "This token does not include an expiration claim."
          : `Time remaining ${formatSessionRemaining(remainingMs)}. The token itself is not shown.`}
      </p>
    </section>
  );
}
