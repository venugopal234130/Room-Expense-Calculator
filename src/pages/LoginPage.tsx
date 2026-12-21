import { useState } from "react";
import { useNavigate } from "react-router";
import { AuthLayout } from "../components/auth/AuthLayout.tsx";
import { PhoneForm } from "../components/auth/PhoneForm.tsx";
import { Alert } from "../components/common/Alert.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { ApiError } from "../services/api.ts";
import { requestOtp } from "../services/authService.ts";

export function LoginPage() {
  const navigate = useNavigate();
  const { pendingPhone, setPendingPhone, notice, dismissNotice } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <AuthLayout>
      <div className="rounded-[28px] border border-black/5 bg-white px-6 py-7 shadow-[0_24px_80px_-40px_rgba(16,33,30,0.55)] sm:px-8 sm:py-9">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">Sign in</p>
        <h1 className="mt-3 text-[2rem] font-semibold tracking-tight text-ink">Welcome Back!</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Login securely using your mobile number.
        </p>
        <div className="mt-6 space-y-3">
          {notice ? (
            <Alert tone="info" onDismiss={dismissNotice}>
              {notice}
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
            setError(null);
            try {
              await requestOtp(value.e164);
              setPendingPhone({
                e164: value.e164,
                countryIso: value.countryIso,
                nationalNumber: value.nationalNumber,
              });
              navigate("/verify-otp");
            } catch (caught) {
              setError(
                caught instanceof ApiError
                  ? caught.message
                  : "We could not send a code. Please try again.",
              );
            } finally {
              setSubmitting(false);
            }
          }}
        />
      </div>
    </AuthLayout>
  );
}
