import { Download, FileText, KeyRound, RefreshCw, ShieldCheck, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  deleteAdminReceipt,
  getAdminOverview,
  listAdminOtpLogs,
  listAdminReceipts,
  listAdminUsers,
  updateAdminUserRole,
  type AdminOtpLog,
  type AdminOverview,
  type AdminReceiptSummary,
  type AdminUserSummary,
} from "../../services/adminService.ts";
import { fetchReceiptPdfBlob } from "../../services/shareService.ts";
import { formatCurrency } from "../../types/expense.types.ts";
import { formatPhoneDisplay } from "../../utils/phoneValidation.ts";
import { Alert } from "../common/Alert.tsx";
import { Button } from "../common/Button.tsx";

type Tab = "users" | "receipts" | "otp";

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function AdminPanel({ currentPhone }: { currentPhone: string | null }) {
  const [tab, setTab] = useState<Tab>("users");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [receipts, setReceipts] = useState<AdminReceiptSummary[]>([]);
  const [otpLogs, setOtpLogs] = useState<AdminOtpLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, us, rc, ot] = await Promise.all([
        getAdminOverview(),
        listAdminUsers(),
        listAdminReceipts(),
        listAdminOtpLogs(),
      ]);
      setOverview(ov);
      setUsers(us);
      setReceipts(rc);
      setOtpLogs(ot);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not load admin data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleRoleToggle(user: AdminUserSummary) {
    const nextRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setBusyId(user.phoneNumber);
    setError(null);
    try {
      await updateAdminUserRole(user.phoneNumber, nextRole);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not update user role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownload(receipt: AdminReceiptSummary) {
    setBusyId(receipt.id);
    setError(null);
    try {
      const blob = await fetchReceiptPdfBlob(receipt.downloadUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = receipt.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not download PDF.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteReceipt(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await deleteAdminReceipt(id);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not delete PDF receipt.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-labelledby="admin-heading" className="mt-10 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-harbor">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Admin console
          </p>
          <h2 id="admin-heading" className="mt-1.5 text-2xl font-bold tracking-[-0.025em] text-ink">
            Full System Overview
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Manage all users, generated PDF receipts, OTP login activity, and shared expenses.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void loadAll()}
          disabled={loading}
          className="sm:w-auto sm:px-4"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {error ? <Alert onDismiss={() => setError(null)}>{error}</Alert> : null}

      {overview ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Users</p>
            <p className="mt-2 text-2xl font-bold text-ink tabular-nums">{overview.totalUsers}</p>
            <p className="mt-1 text-xs text-slate-500">{overview.adminCount} admin</p>
          </div>
          <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">All expenses</p>
            <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
              {formatCurrency(overview.totalExpenseAmount)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{overview.totalExpenses} entries</p>
          </div>
          <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">PDF receipts</p>
            <p className="mt-2 text-2xl font-bold text-harbor tabular-nums">
              {overview.totalReceiptsGenerated}
            </p>
            <p className="mt-1 text-xs text-slate-500">Saved in PostgreSQL</p>
          </div>
          <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">OTP logs</p>
            <p className="mt-2 text-2xl font-bold text-ink tabular-nums">{overview.totalOtpChallenges}</p>
            <p className="mt-1 text-xs text-slate-500">Total login challenges</p>
          </div>
        </div>
      ) : null}

      <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-4 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)] sm:p-6">
        <div className="flex flex-wrap gap-2 border-b border-black/5 pb-3">
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === "users" ? "bg-ink text-white" : "bg-stone-100 text-slate-700 hover:bg-stone-200"
            }`}
          >
            <Users className="size-4" aria-hidden="true" />
            Users ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("receipts")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === "receipts" ? "bg-ink text-white" : "bg-stone-100 text-slate-700 hover:bg-stone-200"
            }`}
          >
            <FileText className="size-4" aria-hidden="true" />
            PDF Receipts ({receipts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("otp")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === "otp" ? "bg-ink text-white" : "bg-stone-100 text-slate-700 hover:bg-stone-200"
            }`}
          >
            <KeyRound className="size-4" aria-hidden="true" />
            OTP Activity ({otpLogs.length})
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading admin data...</p>
        ) : tab === "users" ? (
          <ul className="mt-4 divide-y divide-black/5">
            {users.map((u) => {
              const isSelf = u.phoneNumber === currentPhone;
              return (
                <li key={u.phoneNumber} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {formatPhoneDisplay(u.phoneNumber)}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          u.role === "ADMIN"
                            ? "border-teal-200 bg-teal-50 text-harbor"
                            : "border-slate-200 bg-stone-50 text-slate-600"
                        }`}
                      >
                        {u.role}
                      </span>
                      {isSelf ? (
                        <span className="text-xs text-slate-400">(You)</span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {u.expenseCount} {u.expenseCount === 1 ? "expense" : "expenses"} ({formatCurrency(u.totalAddedAmount)}) · Last login: {formatDateTime(u.lastLoginAt)}
                    </p>
                  </div>
                  {!isSelf ? (
                    <button
                      type="button"
                      disabled={busyId === u.phoneNumber}
                      onClick={() => void handleRoleToggle(u)}
                      className="self-start rounded-xl border border-black/10 px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-stone-100 disabled:opacity-60 sm:self-center"
                    >
                      {u.role === "ADMIN" ? "Make User" : "Make Admin"}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : tab === "receipts" ? (
          receipts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No PDF receipts generated yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-black/5">
              {receipts.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      To {formatPhoneDisplay(r.recipientPhone)} ·{" "}
                      <span className="text-harbor">{formatCurrency(r.splitShareAmount)}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      From {formatPhoneDisplay(r.senderPhone)} · Total {formatCurrency(r.totalAmount)} ({r.expenseCount} entries) · {formatDateTime(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => void handleDownload(r)}
                      className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      PDF
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => void handleDeleteReceipt(r.id)}
                      aria-label={`Delete receipt ${r.fileName}`}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : (
          <ul className="mt-4 divide-y divide-black/5">
            {otpLogs.map((log) => {
              const isExpired = !log.consumed && new Date(log.expiresAt).getTime() < Date.now();
              const statusLabel = log.consumed
                ? "Verified / Closed"
                : isExpired
                  ? "Expired (Unused)"
                  : "Pending OTP";
              const statusStyle = log.consumed
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : isExpired
                  ? "border-slate-200 bg-stone-100 text-slate-600"
                  : "border-amber-200 bg-amber-50 text-amber-800";
              return (
              <li key={log.id} className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">
                    {formatPhoneDisplay(log.phoneNumber)}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-medium ${statusStyle}`}
                  >
                    {statusLabel}
                  </span>
                  {log.failedAttempts > 0 ? (
                    <span className="text-rose-700">{log.failedAttempts} failed</span>
                  ) : null}
                </div>
                <span className="text-slate-500">{formatDateTime(log.createdAt)}</span>
              </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
