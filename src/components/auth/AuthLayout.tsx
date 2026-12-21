import type { ReactNode } from "react";
import { Clock3, ShieldCheck, Smartphone } from "lucide-react";
import { Logo } from "../common/Logo.tsx";

type AuthLayoutProps = {
  children: ReactNode;
};

const points = [
  {
    icon: Smartphone,
    title: "Number, then a code",
    body: "No password to store, reuse, or reset.",
  },
  {
    icon: Clock3,
    title: "Codes expire quickly",
    body: "Each one-time code is valid for five minutes.",
  },
  {
    icon: ShieldCheck,
    title: "Session persists across refresh",
    body: "Stays signed in until your session expires or you log out.",
  },
];

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-svh bg-paper text-ink">
      <div className="mx-auto grid min-h-svh max-w-6xl lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <aside className="relative hidden overflow-hidden bg-ink text-[#f4f1ea] lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            aria-hidden="true"
          >
            <div className="absolute -left-16 top-24 size-72 rounded-full bg-teal-700/30 blur-3xl" />
            <div className="absolute bottom-0 right-0 size-80 rounded-full bg-amber-100/10 blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:42px_42px]" />
          </div>
          <div className="relative">
            <Logo tone="light" />
          </div>
          <div className="relative max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-teal-100/70">
              Secure access
            </p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
              Sign in with the phone already in your pocket.
            </h2>
            <p className="mt-4 text-sm leading-6 text-teal-50/75">
              RoomRentExpense Calculator sends a one-time code and opens a short-lived session. Built for the
              phone OTP API running on this machine.
            </p>
          </div>
          <ul className="relative space-y-4">
            {points.map((point) => (
              <li key={point.title} className="flex gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                  <point.icon className="size-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{point.title}</span>
                  <span className="mt-0.5 block text-sm text-teal-50/70">{point.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
        <main className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[440px]">
            <div className="mb-8 lg:hidden">
              <Logo />
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
