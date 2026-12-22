import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, Image as ImageIcon, Trash2, UploadCloud, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  PAYMENT_MODES,
  formatCurrency,
  formatFileSize,
  type Expense,
  type ExpenseReceipt,
} from "../../types/expense.types.ts";
import {
  expenseFormSchema,
  todayIsoDate,
  validateReceiptFile,
  type ExpenseFormValues,
} from "../../utils/expenseValidation.ts";
import type { GroupExpenseOptions } from "../../services/expenseService.ts";
import type { GroupMember } from "../../services/groupService.ts";
import { Alert } from "../common/Alert.tsx";
import { Button } from "../common/Button.tsx";

type ExpenseFormModalProps = {
  open: boolean;
  defaultPaidBy: string;
  initialExpense: Expense | null;
  saving?: boolean;
  groupMembers?: GroupMember[];
  currentUserId?: string;
  onClose: () => void;
  onSave: (
    values: ExpenseFormValues,
    receipt: ExpenseReceipt | null,
    receiptFile: File | null,
    clearReceipt: boolean,
    groupOptions?: GroupExpenseOptions,
  ) => void | Promise<void>;
};

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-sm text-ink outline-none transition focus:border-harbor focus:ring-4 focus:ring-teal-800/10";
const errorFieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-rose-300 bg-white px-3 text-sm text-ink outline-none transition focus:border-rose-400 focus:ring-4 focus:ring-rose-200/40";

export function ExpenseFormModal({
  open,
  defaultPaidBy,
  initialExpense,
  saving = false,
  groupMembers,
  currentUserId,
  onClose,
  onSave,
}: ExpenseFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [receipt, setReceipt] = useState<ExpenseReceipt | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [clearReceipt, setClearReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [splitType, setSplitType] = useState<"EQUAL" | "CUSTOM" | "LEGACY">("EQUAL");
  const [customSplitUsers, setCustomSplitUsers] = useState<string[]>([]);
  const [customSplitAmounts, setCustomSplitAmounts] = useState<Record<string, string>>({});
  const [splitError, setSplitError] = useState<string | null>(null);
  const pendingObjectUrlRef = useRef<string | null>(null);
  const groupMode = Boolean(groupMembers && currentUserId);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      category: "Room Rent",
      title: "",
      amount: undefined as unknown as number,
      date: todayIsoDate(),
      paidBy: groupMode ? currentUserId! : defaultPaidBy,
      splitAmong: groupMembers?.length ?? 1,
      paymentMode: "UPI",
      status: "Paid",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    const groupMode = Boolean(groupMembers && currentUserId);
    setReceiptError(null);
    setSplitError(null);
    setReceiptFile(null);
    setClearReceipt(false);
    pendingObjectUrlRef.current = null;
    if (initialExpense) {
      reset({
        category: initialExpense.category,
        title: initialExpense.title,
        amount: initialExpense.amount,
        date: initialExpense.date,
        paidBy: groupMode ? initialExpense.paidByUserId ?? currentUserId! : initialExpense.paidBy,
        splitAmong: initialExpense.splitAmong,
        paymentMode: initialExpense.paymentMode,
        status: initialExpense.status,
        notes: initialExpense.notes,
      });
      setReceipt(initialExpense.receipt);
      setSplitType(initialExpense.splitType ?? "LEGACY");
      setCustomSplitUsers(initialExpense.splits?.map((split) => split.userId) ?? []);
      setCustomSplitAmounts(Object.fromEntries(
        (initialExpense.splits ?? []).map((split) => [split.userId, String(split.shareAmount)]),
      ));
    } else {
      reset({
        category: "Room Rent",
        title: "",
        amount: undefined as unknown as number,
        date: todayIsoDate(),
        paidBy: groupMode ? currentUserId! : defaultPaidBy,
        splitAmong: groupMembers?.length ?? 1,
        paymentMode: "UPI",
        status: "Paid",
        notes: "",
      });
      setReceipt(null);
      setSplitType("EQUAL");
      setCustomSplitUsers(groupMembers?.map((member) => member.userId) ?? []);
      setCustomSplitAmounts({});
    }
  }, [open, initialExpense, defaultPaidBy, reset, groupMembers, currentUserId]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (pendingObjectUrlRef.current) {
          URL.revokeObjectURL(pendingObjectUrlRef.current);
          pendingObjectUrlRef.current = null;
        }
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const amountVal = Number(watch("amount"));
  const splitVal = groupMembers && splitType === "EQUAL"
    ? groupMembers.length
    : groupMembers && splitType === "CUSTOM"
      ? customSplitUsers.length
      : Number(watch("splitAmong"));
  const perPerson =
    Number.isFinite(amountVal) && amountVal > 0 && Number.isInteger(splitVal) && splitVal >= 1
      ? amountVal / splitVal
      : null;

  function cleanupPendingUrl() {
    if (pendingObjectUrlRef.current) {
      URL.revokeObjectURL(pendingObjectUrlRef.current);
      pendingObjectUrlRef.current = null;
    }
  }

  function handleClose() {
    cleanupPendingUrl();
    onClose();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateReceiptFile(file);
    if (validationError) {
      setReceiptError(validationError);
      return;
    }

    setReceiptError(null);
    cleanupPendingUrl();
    const previewUrl =
      typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "";
    if (previewUrl) pendingObjectUrlRef.current = previewUrl;
    setReceipt({
      name: file.name,
      size: file.size,
      type: file.type,
      previewUrl,
    });
    setReceiptFile(file);
    setClearReceipt(false);
  }

  function handleRemoveReceipt() {
    cleanupPendingUrl();
    setReceipt(null);
    setReceiptFile(null);
    setClearReceipt(Boolean(initialExpense?.receipt));
    setReceiptError(null);
  }

  const isEditing = Boolean(initialExpense);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
        className="flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between border-b border-black/5 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">
              {isEditing ? "Update entry" : "New entry"}
            </p>
            <h2 id="expense-modal-title" className="mt-1 text-xl font-semibold tracking-tight text-ink">
              {isEditing ? "Edit Expense" : "Add Expense"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-stone-100 hover:text-ink"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit((values) => {
            if (groupMode) {
              if (splitType === "LEGACY") {
                setSplitError("Migrated historical expenses are read-only so no old split participants are invented.");
                return;
              }
              const splits = splitType === "CUSTOM"
                ? customSplitUsers.map((userId) => ({
                    userId,
                    shareAmount: Number(customSplitAmounts[userId]),
                  }))
                : [];
              if (splitType === "CUSTOM") {
                const totalCents = splits.reduce(
                  (total, split) => total + Math.round(split.shareAmount * 100),
                  0,
                );
                if (
                  splits.length === 0 ||
                  splits.some((split) => !Number.isFinite(split.shareAmount) || split.shareAmount <= 0) ||
                  totalCents !== Math.round(values.amount * 100)
                ) {
                  setSplitError("Custom shares must be positive and add up to the expense amount.");
                  return;
                }
              }
              const selectedPayer = groupMembers?.some((member) => member.userId === values.paidBy);
              if (!selectedPayer) {
                setSplitError("Choose a payer who is an active group member.");
                return;
              }
              setSplitError(null);
              pendingObjectUrlRef.current = null;
              void onSave(values, receipt, receiptFile, clearReceipt, {
                paidByUserId: values.paidBy,
                splitType,
                splits,
              });
              return;
            }
            pendingObjectUrlRef.current = null;
            void onSave(values, receipt, receiptFile, clearReceipt);
          })}
          className="overflow-y-auto px-6 py-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="expense-category" className="text-sm font-medium text-slate-700">
                Expense type <span className="text-rose-600">*</span>
              </label>
              <select
                id="expense-category"
                className={errors.category ? errorFieldClass : fieldClass}
                {...register("category")}
              >
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {errors.category ? (
                <p className="mt-1 text-xs text-rose-700">{errors.category.message}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="expense-date" className="text-sm font-medium text-slate-700">
                Date <span className="text-rose-600">*</span>
              </label>
              <input
                id="expense-date"
                type="date"
                className={errors.date ? errorFieldClass : fieldClass}
                {...register("date")}
              />
              {errors.date ? (
                <p className="mt-1 text-xs text-rose-700">{errors.date.message}</p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="expense-title" className="text-sm font-medium text-slate-700">
                Title / description <span className="text-rose-600">*</span>
              </label>
              <input
                id="expense-title"
                type="text"
                placeholder="e.g. December Room Rent, BESCOM Electricity Bill"
                className={errors.title ? errorFieldClass : fieldClass}
                {...register("title")}
              />
              {errors.title ? (
                <p className="mt-1 text-xs text-rose-700">{errors.title.message}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="expense-amount" className="text-sm font-medium text-slate-700">
                Amount (₹) <span className="text-rose-600">*</span>
              </label>
              <input
                id="expense-amount"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                placeholder="12000"
                className={errors.amount ? errorFieldClass : fieldClass}
                {...register("amount")}
              />
              {errors.amount ? (
                <p className="mt-1 text-xs text-rose-700">{errors.amount.message}</p>
              ) : null}
            </div>

            {groupMode ? (
              <>
                <input type="hidden" {...register("splitAmong")} />
                <div>
                  <label htmlFor="expense-split-type" className="text-sm font-medium text-slate-700">
                    Split type
                  </label>
                  <select
                    id="expense-split-type"
                    value={splitType}
                    disabled={splitType === "LEGACY"}
                    onChange={(event) => {
                      const nextType = event.target.value as "EQUAL" | "CUSTOM";
                      setSplitType(nextType);
                      setSplitError(null);
                      setValue("splitAmong", nextType === "EQUAL"
                        ? groupMembers?.length ?? 1
                        : customSplitUsers.length || groupMembers?.length || 1);
                    }}
                    className={fieldClass}
                  >
                    {splitType === "LEGACY" ? <option value="LEGACY">Historical (read only)</option> : null}
                    <option value="EQUAL">Equal across all members</option>
                    <option value="CUSTOM">Custom shares</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="expense-paid-by" className="text-sm font-medium text-slate-700">
                    Paid by
                  </label>
                  <select id="expense-paid-by" className={fieldClass} {...register("paidBy")}>
                    {groupMembers?.map((member) => (
                      <option key={member.userId} value={member.userId}>
                        {member.phoneNumber}
                      </option>
                    ))}
                  </select>
                </div>
                {splitType === "CUSTOM" ? (
                  <div className="space-y-3 rounded-2xl border border-black/10 bg-stone-50/70 p-4 sm:col-span-2">
                    <p className="text-sm font-medium text-slate-700">Choose participants and set each share</p>
                    {groupMembers?.map((member) => {
                      const selected = customSplitUsers.includes(member.userId);
                      return (
                        <div key={member.userId} className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            aria-label={`Include ${member.phoneNumber}`}
                            checked={selected}
                            onChange={(event) => {
                              const nextUsers = event.target.checked
                                ? [...customSplitUsers, member.userId]
                                : customSplitUsers.filter((id) => id !== member.userId);
                              setCustomSplitUsers(nextUsers);
                              setValue("splitAmong", Math.max(1, nextUsers.length));
                              setSplitError(null);
                            }}
                            className="size-4 accent-teal-800"
                          />
                          <span className="min-w-0 flex-1 truncate text-sm text-slate-700">
                            {member.phoneNumber}
                          </span>
                          {selected ? (
                            <input
                              aria-label={`Share for ${member.phoneNumber}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              inputMode="decimal"
                              value={customSplitAmounts[member.userId] ?? ""}
                              onChange={(event) => {
                                setCustomSplitAmounts((current) => ({
                                  ...current,
                                  [member.userId]: event.target.value,
                                }));
                                setSplitError(null);
                              }}
                              placeholder="₹ share"
                              className="h-10 w-32 rounded-xl border border-black/10 bg-white px-3 text-sm outline-none focus:border-harbor"
                            />
                          ) : null}
                        </div>
                      );
                    })}
                    <p className="text-xs text-slate-500">
                      Enter shares totalling {Number.isFinite(amountVal) ? formatCurrency(amountVal) : "the expense amount"}.
                    </p>
                  </div>
                ) : splitType === "EQUAL" && amountVal > 0 ? (
                  <div className="rounded-2xl border border-teal-800/15 bg-teal-50/70 px-4 py-3 text-sm text-ink sm:col-span-2">
                    Equal shares are calculated across {groupMembers?.length ?? 0} active group members.
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="expense-split" className="text-sm font-medium text-slate-700">
                    Split among (people) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="expense-split"
                    type="number"
                    step="1"
                    min="1"
                    max="50"
                    inputMode="numeric"
                    className={errors.splitAmong ? errorFieldClass : fieldClass}
                    {...register("splitAmong")}
                  />
                  {errors.splitAmong ? (
                    <p className="mt-1 text-xs text-rose-700">{errors.splitAmong.message}</p>
                  ) : null}
                </div>
                {perPerson !== null ? (
                  <div className="rounded-2xl border border-teal-800/15 bg-teal-50/70 px-4 py-3 text-sm text-ink sm:col-span-2">
                    <span className="text-slate-600">Per-person share: </span>
                    <span className="font-semibold text-harbor">{formatCurrency(perPerson)}</span>
                    <span className="text-slate-500">
                      {" "}({splitVal} {splitVal === 1 ? "person" : "people"})
                    </span>
                  </div>
                ) : null}
                <div>
                  <label htmlFor="expense-paid-by" className="text-sm font-medium text-slate-700">
                    Paid by <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="expense-paid-by"
                    type="text"
                    placeholder="Name or mobile number"
                    className={errors.paidBy ? errorFieldClass : fieldClass}
                    {...register("paidBy")}
                  />
                  {errors.paidBy ? (
                    <p className="mt-1 text-xs text-rose-700">{errors.paidBy.message}</p>
                  ) : null}
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="expense-payment-mode" className="text-sm font-medium text-slate-700">
                  Payment mode <span className="text-rose-600">*</span>
                </label>
                <select
                  id="expense-payment-mode"
                  className={errors.paymentMode ? errorFieldClass : fieldClass}
                  {...register("paymentMode")}
                >
                  {PAYMENT_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="expense-status" className="text-sm font-medium text-slate-700">
                  Status <span className="text-rose-600">*</span>
                </label>
                <select
                  id="expense-status"
                  className={errors.status ? errorFieldClass : fieldClass}
                  {...register("status")}
                >
                  {EXPENSE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="expense-receipt" className="text-sm font-medium text-slate-700">
                Receipt <span className="text-xs font-normal text-slate-400">(optional, JPG/PNG/WEBP/PDF, max 5 MB)</span>
              </label>
              <input
                ref={fileInputRef}
                id="expense-receipt"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
              {receipt ? (
                <div className="mt-1.5 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-stone-50 p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {receipt.type.startsWith("image/") && receipt.previewUrl ? (
                      <img
                        src={receipt.previewUrl}
                        alt="Receipt preview"
                        className="size-12 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-harbor">
                        {receipt.type === "application/pdf" ? (
                          <FileText className="size-5" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="size-5" aria-hidden="true" />
                        )}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{receipt.name}</p>
                      <p className="text-xs text-slate-500">{formatFileSize(receipt.size)}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-harbor transition hover:bg-teal-50"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveReceipt}
                      aria-label="Remove receipt"
                      className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1.5 flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-black/15 bg-stone-50/70 px-4 py-5 text-center transition hover:border-harbor/50 hover:bg-teal-50/40"
                >
                  <UploadCloud className="size-5 text-harbor" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-700">Click to upload bill or receipt</span>
                  <span className="text-xs text-slate-500">JPG, PNG, WEBP, or PDF up to 5 MB</span>
                </button>
              )}
              {receiptError ? (
                <div className="mt-2">
                  <Alert>{receiptError}</Alert>
                </div>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="expense-notes" className="text-sm font-medium text-slate-700">
                Notes <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="expense-notes"
                rows={2}
                placeholder="e.g. Meter reading 1420–1560, paid to landlord via GPay"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-harbor focus:ring-4 focus:ring-teal-800/10"
                {...register("notes")}
              />
              {errors.notes ? (
                <p className="mt-1 text-xs text-rose-700">{errors.notes.message}</p>
              ) : null}
            </div>
          </div>

          {splitError ? <p className="mt-3 text-sm text-rose-700">{splitError}</p> : null}

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-black/5 pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              className="sm:w-auto sm:px-6"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="sm:w-auto sm:px-6">
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Save Expense"}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
