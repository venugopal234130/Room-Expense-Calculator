import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { AuthLayout } from "../components/auth/AuthLayout.tsx";
import { OtpInput } from "../components/auth/OtpInput.tsx";
import { Alert } from "../components/common/Alert.tsx";
import { Button } from "../components/common/Button.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { ApiError } from "../services/api.ts";
import { requestOtp, verifyOtp } from "../services/authService.ts";
import { emptyOtp, isCompleteOtp, OTP_RESEND_SECONDS } from "../utils/otpValidation.ts";
import { formatPhoneDisplay } from "../utils/phoneValidation.ts";

export function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { pendingPhone, completeLogin } = useAuth();
  const [otp, setOtp] = useState(emptyOtp);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(OTP_RESEND_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    "If this number can receive SMS, a code is on the way.",
  );
  const verifyLock = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!pendingPhone) {
    return <Navigate to="/login" replace />;
  }

  const phone = pendingPhone;
  const ready = isCompleteOtp(otp);

  async function handleVerify() {
    if (!ready || verifyLock.current) return;
    verifyLock.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const session = await verifyOtp(phone.e164, otp);
      if (!session.accessToken) {
        setError("The server did not return an access token. Please try again.");
        return;
      }
      completeLogin(session, phone.e164, `/dashboard${location.search}`);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "We could not verify that code. Please try again.",
      );
    } finally {
      verifyLock.current = false;
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (secondsLeft > 0 || resending) return;
    setResending(true);
    setError(null);
    try {
      await requestOtp(phone.e164);
      setOtp(emptyOtp());
      setSecondsLeft(OTP_RESEND_SECONDS);
      setInfo("A new code was requested. It replaces the previous one.");
    } catch (caught) {
      const message =
        caught instanceof ApiError
          ? caught.message
          : "We could not resend the code. Please try again.";
      setError(message);
      if (caught instanceof ApiError && caught.kind === "rate_limit") {
        setSecondsLeft(OTP_RESEND_SECONDS);
      }
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout>
      <div className="rounded-[28px] border border-slate-900/[0.06] bg-white/95 px-6 py-8 shadow-[0_30px_90px_-42px_rgba(11,31,28,0.38),0_2px_6px_rgba(11,31,28,0.03)] backdrop-blur sm:px-9 sm:py-10">
        <button
          type="button"
          onClick={() => navigate(`/login${location.search}`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Change number
        </button>
        <h1 className="mt-5 text-[2rem] font-semibold tracking-tight">Enter the code</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Sent to <span className="font-semibold text-ink">{formatPhoneDisplay(phone.e164)}</span>
        </p>
        <div className="mt-6 space-y-3">
          {info ? <Alert tone="info">{info}</Alert> : null}
          {error ? <Alert>{error}</Alert> : null}
        </div>
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            void handleVerify();
          }}
        >
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} invalid={Boolean(error)} />
          <div className="mt-6 space-y-3">
            <Button
              type="submit"
              loading={submitting}
              loadingLabel="Verifying"
              disabled={!ready || submitting}
            >
              Verify OTP
            </Button>
            <Button
              type="button"
              variant="secondary"
              loading={resending}
              loadingLabel="Resending"
              disabled={secondsLeft > 0 || resending || submitting}
              onClick={() => {
                void handleResend();
              }}
            >
              {secondsLeft > 0 ? `Resend OTP in ${secondsLeft}s` : "Resend OTP"}
            </Button>
          </div>
        </form>
        <p className="mt-4 text-center text-xs leading-5 text-slate-500" aria-live="polite">
          {secondsLeft > 0
            ? `You can request another code in ${secondsLeft} seconds.`
            : "You can request another code now."}
        </p>
        <p className="mt-3 text-center text-xs leading-5 text-slate-400">
          Local development prints the code in the Spring Boot console when the SMS provider is set
          to log. The code is not stored in the browser.
        </p>
      </div>
    </AuthLayout>
  );
}
