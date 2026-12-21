import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "./Spinner.tsx";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  loadingLabel?: string;
  variant?: "primary" | "secondary" | "ghost";
  children: ReactNode;
};

const variants = {
  primary:
    "bg-harbor text-white shadow-[0_10px_24px_-16px_rgba(15,118,110,0.9)] hover:bg-harbor-dark disabled:bg-teal-900/30",
  secondary:
    "border border-black/10 bg-white text-ink hover:bg-foam disabled:text-slate-400",
  ghost: "bg-transparent text-ink hover:bg-black/5 disabled:text-slate-400",
};

export function Button({
  loading = false,
  loadingLabel,
  variant = "primary",
  children,
  disabled,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? <Spinner label={loadingLabel ?? "Please wait"} /> : children}
    </button>
  );
}
