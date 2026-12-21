import type { ReactNode } from "react";
import { FileText, ShieldCheck, Smartphone, Sparkles, Users } from "lucide-react";
import { Logo } from "../common/Logo.tsx";

type AuthLayoutProps = {
  children: ReactNode;
};

const points = [
  {
    icon: Smartphone,
    title: "Instant OTP sign-in",
    body: "Passwordless access using just your mobile number.",
  },
  {
    icon: Users,
    title: "Effortless rent & bill splits",
    body: "Track room rent, electricity, Wi-Fi, and groceries together.",
  },
  {
    icon: FileText,
    title: "One-click PDF statements",
    body: "Generate and share clean per-person summaries anytime.",
  },
];

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-svh bg-paper text-ink">
      <div className="mx-auto grid min-h-svh max-w-[1380px] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#071a17] via-[#0c2b26] to-[#081d1a] text-[#f6f4ef] lg:flex lg:flex-col lg:justify-between lg:gap-6 lg:px-12 lg:py-8">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-24 top-10 size-[420px] rounded-full bg-teal-500/20 blur-[110px]" />
            <div className="absolute -bottom-24 right-0 size-[380px] rounded-full bg-emerald-400/10 blur-[100px]" />
            <div className="absolute right-12 top-1/3 size-48 rounded-full bg-amber-200/[0.06] blur-[80px]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_88%)]" />
          </div>

          <div className="relative flex items-center justify-between">
            <Logo tone="light" showTagline />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-teal-100/90 backdrop-blur">
              <Sparkles className="size-3 text-teal-300" aria-hidden="true" />
              Fintech-grade security
            </span>
          </div>

          <div className="relative max-w-lg py-4">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-200">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Shared living wallet
            </p>
            <h2 className="mt-4 text-[2.45rem] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
              Every flat expense,{" "}
              <span className="bg-gradient-to-r from-teal-200 via-emerald-200 to-amber-100 bg-clip-text text-transparent">
                balanced cleanly.
              </span>
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-6 text-teal-50/70">
              FlatWallet keeps rent, utility bills, receipts, and roommate splits organized in one
              fast, private workspace.
            </p>
          </div>

          <ul className="relative grid gap-2.5">
            {points.map((point) => (
              <li
                key={point.title}
                className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.04] p-3 backdrop-blur-sm transition hover:border-white/[0.12] hover:bg-white/[0.06]"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-teal-300/20 bg-teal-400/15 text-teal-200">
                  <point.icon className="size-[18px]" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">{point.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-teal-50/65">
                    {point.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <main className="relative flex items-center justify-center overflow-hidden px-5 py-10 sm:px-10">
          <div
            className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-teal-500/[0.07] blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-amber-300/[0.07] blur-3xl"
            aria-hidden="true"
          />
          <div className="animate-fw-fade-up relative w-full max-w-[448px]">
            <div className="mb-8 flex justify-center lg:hidden">
              <Logo showTagline />
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
