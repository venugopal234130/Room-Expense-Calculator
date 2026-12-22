import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { AuthLayout } from "../components/auth/AuthLayout.tsx";
import { PhoneForm } from "../components/auth/PhoneForm.tsx";
import { Alert } from "../components/common/Alert.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { ApiError, api } from "../services/api.ts";
import { requestOtp } from "../services/authService.ts";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { pendingPhone, setPendingPhone, notice, dismissNotice } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [slowWake, setSlowWake] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slowTimerRef = useRef<number | null>(null);

  // Gently wake sleeping cloud hosts (e.g. Render free tier) while user enters their number.
  useEffect(() => {
    const base = api.defaults.baseURL;
    if (!base || base.includes("localhost") || base.includes("127.0.0.1")) return;
    const controller = new AbortController();
    fetch(base, { mode: "no-cors", signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      if (slowTimerRef.current !== null) window.clearTimeout(slowTimerRef.current);
    };
  }, []);

  return (
    <AuthLayout>
      <div className="rounded-[28px] border border-slate-900/[0.06] bg-white/95 px-6 py-8 shadow-[0_30px_90px_-42px_rgba(11,31,28,0.38),0_2px_6px_rgba(11,31,28,0.03)] backdrop-blur sm:px-9 sm:py-10">
        <span className="inline-flex items-center rounded-full border border-teal-800/10 bg-foam px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-harbor">
          Sign in
        </span>
        <h1 className="mt-4 text-[2rem] font-bold tracking-[-0.03em] text-ink">Welcome Back!</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Login securely using your mobile number.
        </p>
        <div className="mt-6 space-y-3">
          {notice ? (
            <Alert tone="info" onDismiss={dismissNotice}>
              {notice}
            </Alert>
          ) : null}
          {slowWake && submitting ? (
            <Alert tone="info">
              Waking up the FlatWallet server. The first response can take up to a minute; keep this page open.
            </Alert>
          ) : null}
          {error ? <Alert>{error}</Alert> : null}
        </div>
        <PhoneForm
          initialCountryIso={pendingPhone?.countryIso}
          initialNationalNumber={pendingPhone?.nationalNumber}
          submitting={submitting}
          onSubmit={async (value) => {
            if (submitting) return;
            setSubmitting(true);
            setSlowWake(false);
            setError(null);
            slowTimerRef.current = window.setTimeout(() => setSlowWake(true), 3500);
            try {
              await requestOtp(value.e164);
              setPendingPhone({
                e164: value.e164,
                countryIso: value.countryIso,
                nationalNumber: value.nationalNumber,
              });
              navigate(`/verify-otp${location.search}`);
            } catch (caught) {
              setError(
                caught instanceof ApiError
                  ? caught.message
                  : "We could not send a code. Please try again.",
              );
            } finally {
              if (slowTimerRef.current !== null) {
                window.clearTimeout(slowTimerRef.current);
                slowTimerRef.current = null;
              }
              setSlowWake(false);
              setSubmitting(false);
            }
          }}
        />
      </div>
    </AuthLayout>
  );
}
