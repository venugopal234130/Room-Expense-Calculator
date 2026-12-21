import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "../common/Logo.tsx";

type DashboardLayoutProps = {
  onLogout: () => void;
  children: ReactNode;
};

export function DashboardLayout({ onLogout, children }: DashboardLayoutProps) {
  return (
    <div className="min-h-svh bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-slate-900/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo showTagline />
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-900/[0.08] bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-900/15 hover:bg-stone-50 hover:text-ink"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </header>
      <main className="animate-fw-fade-up mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {children}
      </main>
    </div>
  );
}
