import { AlertCircle, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

type AlertProps = {
  tone?: "error" | "info" | "success";
  children: ReactNode;
  onDismiss?: () => void;
};

const tones = {
  error: "border-rose-200 bg-rose-50 text-rose-900",
  info: "border-teal-200 bg-foam text-teal-950",
  success: "border-emerald-200 bg-emerald-50 text-emerald-950",
};

export function Alert({ tone = "error", children, onDismiss }: AlertProps) {
  const Icon = tone === "success" ? CircleCheck : tone === "info" ? Info : AlertCircle;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-sm leading-5 ${tones[tone]}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">{children}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg px-1 text-xs font-semibold uppercase tracking-wide opacity-70 hover:opacity-100"
        >
          Dismiss
        </button>
      ) : null}
    </div>
  );
}
