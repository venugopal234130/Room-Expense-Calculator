import {
  Calendar,
  Droplets,
  FileText,
  Flame,
  Home,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Search,
  Share2,
  ShoppingBasket,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  Wifi,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  formatCurrency,
  formatDisplayDate,
  formatFileSize,
  type Expense,
  type ExpenseCategory,
  type ExpenseReceipt,
  type ExpenseStatus,
} from "../../types/expense.types.ts";
import type { ExpenseFormValues } from "../../utils/expenseValidation.ts";
import type { GroupMember, GroupRole } from "../../services/groupService.ts";
import {
  createExpense,
  deleteExpense,
  fetchReceiptBlobUrl,
  listExpenses,
  updateExpense,
  uploadExpenseReceipt,
} from "../../services/expenseService.ts";
import { Alert } from "../common/Alert.tsx";
import { Button } from "../common/Button.tsx";
import { ExpenseFormModal } from "./ExpenseFormModal.tsx";

const ShareModal = lazy(() =>
  import("./ShareModal.tsx").then((m) => ({ default: m.ShareModal })),
);

const CATEGORY_ICONS: Record<ExpenseCategory, LucideIcon> = {
  "Room Rent": Home,
  Electricity: Zap,
  Water: Droplets,
  "Wi-Fi / Internet": Wifi,
  Groceries: ShoppingBasket,
  "Gas / Cylinder": Flame,
  Maintenance: Wrench,
  "Cleaning / Maid": Sparkles,
  Other: Receipt,
};

const STATUS_STYLES: Record<ExpenseStatus, string> = {
  Paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  "Partially Paid": "bg-sky-50 text-sky-800 border-sky-200",
};

type ExpenseSectionProps = {
  defaultPaidBy: string;
  isAdmin?: boolean;
  groupId?: string;
  groupName?: string;
  groupRole?: GroupRole;
  groupMembers?: GroupMember[];
  currentUserId?: string;
  readOnly?: boolean;
};

function currentMonthPrefix(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const LEGACY_GROUP_ID = "00000000-0000-0000-0000-000000000001";

export function ExpenseSection({
  defaultPaidBy,
  isAdmin = false,
  groupId,
  groupName,
  groupRole,
  groupMembers,
  currentUserId,
  readOnly = false,
}: ExpenseSectionProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<ExpenseReceipt | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const expensesRef = useRef<Expense[]>([]);

  expensesRef.current = expenses;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setExpenses([]);
    listExpenses(groupId)
      .then((data) => {
        if (active) setExpenses(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load expenses.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      expensesRef.current.forEach((item) => {
        if (item.receipt?.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(item.receipt.previewUrl);
        }
      });
    };
  }, [groupId]);

  const stats = useMemo(() => {
    const monthPrefix = currentMonthPrefix();
    let total = 0;
    let thisMonth = 0;
    let totalShare = 0;
    let pendingAmount = 0;
    let receiptsCount = 0;

    for (const item of expenses) {
      total += item.amount;
      if (item.date.startsWith(monthPrefix)) thisMonth += item.amount;
      if (groupId) {
        if (item.splitType !== "LEGACY") {
          totalShare += item.splits?.find((split) => split.userId === currentUserId)?.shareAmount ?? 0;
        }
      } else {
        totalShare += item.amount / item.splitAmong;
      }
      if (item.status !== "Paid") pendingAmount += item.amount;
      if (item.receipt) receiptsCount += 1;
    }
    return { total, thisMonth, totalShare, pendingAmount, receiptsCount };
  }, [expenses, groupId, currentUserId]);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses
      .filter((item) => {
        if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
        if (statusFilter !== "All" && item.status !== statusFilter) return false;
        if (!query) return true;
        return (
          item.title.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          item.paidBy.toLowerCase().includes(query) ||
          item.notes.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [expenses, search, categoryFilter, statusFilter]);

  function openAddModal() {
    setEditingExpense(null);
    setModalOpen(true);
  }

  function openEditModal(expense: Expense) {
    setEditingExpense(expense);
    setModalOpen(true);
  }

  async function handleSave(
    values: ExpenseFormValues,
    receipt: ExpenseReceipt | null,
    receiptFile: File | null,
    clearReceipt: boolean,
    groupOptions?: Parameters<typeof createExpense>[2],
  ) {
    setSaving(true);
    setError(null);
    try {
      let saved: Expense;
      if (editingExpense) {
        saved = await updateExpense(editingExpense.id, values, clearReceipt, groupId, groupOptions);
        if (receiptFile) {
          saved = await uploadExpenseReceipt(saved.id, receiptFile, groupId);
        }
        setExpenses((current) =>
          current.map((item) => (item.id === editingExpense.id ? saved : item)),
        );
        setFeedback(`Updated "${saved.title}".`);
      } else {
        saved = await createExpense(values, groupId, groupOptions);
        if (receiptFile) {
          saved = await uploadExpenseReceipt(saved.id, receiptFile, groupId);
        }
        setExpenses((current) => [saved, ...current]);
        setFeedback(`Added "${saved.title}" (${formatCurrency(saved.amount)}).`);
      }
      if (receipt?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(receipt.previewUrl);
      }
      setModalOpen(false);
      setEditingExpense(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save expense.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(expense: Expense) {
    setError(null);
    try {
      await deleteExpense(expense.id, groupId);
      if (expense.receipt?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(expense.receipt.previewUrl);
      }
      setExpenses((current) => current.filter((item) => item.id !== expense.id));
      setFeedback(`Removed "${expense.title}".`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not delete expense.");
    }
  }

  async function openReceiptPreview(receipt: ExpenseReceipt) {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    if (receipt.previewUrl.startsWith("/api/")) {
      try {
        const blobUrl = await fetchReceiptBlobUrl(receipt.previewUrl);
        setPreviewObjectUrl(blobUrl);
        setPreviewReceipt({ ...receipt, previewUrl: blobUrl });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Could not load receipt.");
      }
    } else {
      setPreviewReceipt(receipt);
    }
  }

  function closeReceiptPreview() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setPreviewReceipt(null);
  }

  const hasActiveFilters =
    search.trim() !== "" || categoryFilter !== "All" || statusFilter !== "All";
  const canShare = groupId
    ? groupId === LEGACY_GROUP_ID && groupRole === "ADMIN"
    : isAdmin;

  return (
    <section aria-labelledby="expenses-heading" className="mt-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">
            {groupName ?? "FlatWallet"}
          </p>
          <h2 id="expenses-heading" className="mt-1.5 text-2xl font-bold tracking-[-0.025em] text-ink">
            Expenses
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Track rent, utilities, groceries, receipts, and per-person splits.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canShare ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShareOpen(true)}
              className="sm:w-auto sm:px-5"
            >
              <Share2 className="size-4" aria-hidden="true" />
              Share
            </Button>
          ) : null}
          {!readOnly ? (
            <Button type="button" onClick={openAddModal} className="sm:w-auto sm:px-5">
              <Plus className="size-4" aria-hidden="true" />
              Add Expense
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <Alert onDismiss={() => setError(null)}>{error}</Alert>
      ) : null}

      {feedback ? (
        <Alert tone="info" onDismiss={() => setFeedback(null)}>
          {feedback}
        </Alert>
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-38px_rgba(11,31,28,0.45)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Total expenses
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-stone-100 text-slate-600 transition group-hover:bg-foam group-hover:text-harbor">
              <Wallet className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-ink tabular-nums">
            {formatCurrency(stats.total)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {expenses.length} {expenses.length === 1 ? "entry" : "entries"}
          </p>
        </div>
        <div className="group rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-38px_rgba(11,31,28,0.45)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              This month
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-stone-100 text-slate-600 transition group-hover:bg-foam group-hover:text-harbor">
              <Calendar className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-ink tabular-nums">
            {formatCurrency(stats.thisMonth)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Current calendar month</p>
        </div>
        <div className="group rounded-3xl border border-teal-800/15 bg-gradient-to-br from-white to-foam/70 p-5 shadow-[0_18px_50px_-38px_rgba(13,122,111,0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-38px_rgba(13,122,111,0.5)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-harbor">
              Avg. split share
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-harbor/10 text-harbor">
              <Users className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-harbor tabular-nums">
            {formatCurrency(stats.totalShare)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {groupId ? "Your recorded expense shares" : "Sum of per-person shares"}
          </p>
        </div>
        <div className="group rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-38px_rgba(11,31,28,0.45)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Pending / receipts
            </p>
            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <TrendingUp className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight text-ink tabular-nums">
            {formatCurrency(stats.pendingAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.receiptsCount} {stats.receiptsCount === 1 ? "receipt" : "receipts"} attached
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-4 shadow-[0_18px_50px_-38px_rgba(11,31,28,0.35)] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, category, payer, or notes..."
              aria-label="Search expenses"
              className="h-10 w-full rounded-xl border border-black/10 bg-stone-50/70 pl-9 pr-3 text-sm text-ink outline-none transition focus:border-harbor focus:bg-white focus:ring-4 focus:ring-teal-800/10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by expense type"
            className="h-10 rounded-xl border border-black/10 bg-stone-50/70 px-3 text-sm text-ink outline-none transition focus:border-harbor focus:bg-white"
          >
            <option value="All">All types</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by payment status"
            className="h-10 rounded-xl border border-black/10 bg-stone-50/70 px-3 text-sm text-ink outline-none transition focus:border-harbor focus:bg-white"
          >
            <option value="All">All statuses</option>
            {EXPENSE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="mt-6 space-y-3" aria-label="Loading expenses" aria-busy="true">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-900/[0.04] bg-stone-50/70 p-4"
              >
                <div className="flex flex-1 items-center gap-3">
                  <div className="size-10 shrink-0 animate-pulse rounded-2xl bg-stone-200/80" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-40 animate-pulse rounded-full bg-stone-200/80" />
                    <div className="h-3 w-64 max-w-full animate-pulse rounded-full bg-stone-200/60" />
                  </div>
                </div>
                <div className="space-y-2 text-right">
                  <div className="ml-auto h-4 w-20 animate-pulse rounded-full bg-stone-200/80" />
                  <div className="ml-auto h-3 w-24 animate-pulse rounded-full bg-stone-200/60" />
                </div>
              </div>
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-stone-50/60 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-harbor">
              <Receipt className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-ink">No expenses added yet</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Start by adding room rent, electricity, Wi-Fi, or groceries along with optional
              receipts.
            </p>
            {!readOnly ? (
              <Button type="button" onClick={openAddModal} className="mt-5 sm:w-auto sm:px-5">
                <Plus className="size-4" aria-hidden="true" />
                Add your first expense
              </Button>
            ) : null}
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-black/10 bg-stone-50/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-ink">No matching expenses found.</p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("All");
                  setStatusFilter("All");
                }}
                className="mt-2 text-sm font-semibold text-harbor hover:underline"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 divide-y divide-black/5">
            {filteredExpenses.map((expense) => {
              const Icon = CATEGORY_ICONS[expense.category];
              const share = groupId
                ? expense.splitType === "LEGACY"
                  ? null
                  : expense.splits?.find((split) => split.userId === currentUserId)?.shareAmount ?? 0
                : expense.amount / expense.splitAmong;
              return (
                <article
                  key={expense.id}
                  className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-harbor">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-ink">{expense.title}</h3>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[expense.status]}`}
                        >
                          {expense.status}
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span>{expense.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDisplayDate(expense.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Paid by {expense.paidBy}</span>
                        <span aria-hidden="true">·</span>
                        <span>{expense.paymentMode}</span>
                      </p>
                      {expense.notes ? (
                        <p className="mt-1 text-xs text-slate-500">{expense.notes}</p>
                      ) : null}
                      {expense.receipt ? (
                        <button
                          type="button"
                          onClick={() => void openReceiptPreview(expense.receipt!)}
                          className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-teal-50 hover:text-harbor"
                        >
                          <Paperclip className="size-3.5" aria-hidden="true" />
                          <span className="max-w-[180px] truncate">{expense.receipt.name}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-base font-bold text-ink tabular-nums">
                        {formatCurrency(expense.amount)}
                      </p>
                      {share !== null ? (
                        <p className="text-xs text-slate-500 tabular-nums">
                          {groupId ? "Your share: " : ""}{formatCurrency(share)}{groupId ? "" : ` / person (${expense.splitAmong})`}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500">Historical split details are unavailable</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {!readOnly && (!groupId || (
                        expense.splitType !== "LEGACY"
                        && (groupRole === "ADMIN" || expense.createdByUserId === currentUserId)
                      )) ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(expense)}
                            aria-label={`Edit ${expense.title}`}
                            className="inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-stone-100 hover:text-ink"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(expense)}
                            aria-label={`Delete ${expense.title}`}
                            className="inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ExpenseFormModal
        open={modalOpen}
        defaultPaidBy={defaultPaidBy}
        initialExpense={editingExpense}
        saving={saving}
        groupMembers={groupId ? groupMembers : undefined}
        currentUserId={groupId ? currentUserId : undefined}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSave}
      />

      {canShare && shareOpen ? (
        <Suspense fallback={null}>
          <ShareModal
            open={shareOpen}
            totalAmount={stats.total}
            splitShareAmount={stats.totalShare}
            expenseCount={expenses.length}
            onClose={() => setShareOpen(false)}
          />
        </Suspense>
      ) : null}

      {previewReceipt
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
              onClick={(event) => {
                if (event.target === event.currentTarget) closeReceiptPreview();
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Receipt preview"
                className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{previewReceipt.name}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(previewReceipt.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={closeReceiptPreview}
                    aria-label="Close receipt preview"
                    className="inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-stone-100 hover:text-ink"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex max-h-[70svh] items-center justify-center overflow-auto bg-stone-50 p-4">
                  {previewReceipt.type.startsWith("image/") && previewReceipt.previewUrl ? (
                    <img
                      src={previewReceipt.previewUrl}
                      alt={previewReceipt.name}
                      className="max-h-[62svh] rounded-xl object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                      <FileText className="size-10 text-harbor" aria-hidden="true" />
                      <p className="text-sm text-slate-600">PDF receipt attached.</p>
                      {previewReceipt.previewUrl ? (
                        <a
                          href={previewReceipt.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl bg-harbor px-4 py-2 text-sm font-semibold text-white transition hover:bg-harbor-dark"
                        >
                          Open PDF
                        </a>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
