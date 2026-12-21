import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("UI error", error.name, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-svh items-center justify-center bg-paper px-6">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-[0_24px_80px_-40px_rgba(16,33,30,0.5)]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">RoomRentExpense Calculator</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The page hit an unexpected error. Reload to continue signing in.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign("/login")}
            className="mt-6 h-12 rounded-2xl bg-harbor px-5 text-sm font-semibold text-white"
          >
            Back to sign in
          </button>
        </div>
      </div>
    );
  }
}
