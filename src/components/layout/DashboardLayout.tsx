import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "../common/Logo.tsx";

type DashboardLayoutProps = {
  onLogout: () => void;
  children: ReactNode;
};

export function DashboardLayout({ onLogout, children }: DashboardLayoutProps) {
  return (
    <div className="min-h-svh bg-[#f7f5f0] text-ink">
      <header className="sticky top-0 z-10 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-700 transition hover:bg-stone-100"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
