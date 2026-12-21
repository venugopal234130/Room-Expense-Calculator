import {
  Check,
  CheckCircle2,
  Download,
  FileText,
  MessageCircle,
  MessageSquare,
  Share2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  fetchReceiptPdfBlob,
  generateAndSendPdfs,
  getAbsoluteReceiptUrl,
  listLoggedInUsers,
  type GeneratedReceipt,
  type LoggedInUser,
  type SharePdfResult,
} from "../../services/shareService.ts";
import { formatCurrency } from "../../types/expense.types.ts";
import { formatPhoneDisplay } from "../../utils/phoneValidation.ts";
import { Alert } from "../common/Alert.tsx";
import { Button } from "../common/Button.tsx";

type ShareModalProps = {
  open: boolean;
  totalAmount: number;
  splitShareAmount: number;
  expenseCount: number;
  onClose: () => void;
};

function toWaNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

function canShareFiles(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function";
}

export function ShareModal({
  open,
  totalAmount,
  splitShareAmount,
  expenseCount,
  onClose,
}: ShareModalProps) {
  const [users, setUsers] = useState<LoggedInUser[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<SharePdfResult | null>(null);
  const [busyReceiptId, setBusyReceiptId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    setSelected([]);
    setNote("");
    setResult(null);
    listLoggedInUsers()
      .then((data) => {
        if (active) setUsers(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load logged-in users.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const allSelected = users.length > 0 && selected.length === users.length;

  function toggleUser(phone: string) {
    setSelected((current) =>
      current.includes(phone) ? current.filter((item) => item !== phone) : [...current, phone],
    );
  }

  function toggleAll() {
    if (allSelected) {
      setSelected([]);
    } else {
      setSelected(users.map((u) => u.phoneNumber));
    }
  }

  async function handleGenerateAndSend() {
    if (selected.length === 0) return;
    setGenerating(true);
    setError(null);
    try {
      const response = await generateAndSendPdfs(selected, note);
      setResult(response);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not generate PDF receipts.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownload(receipt: GeneratedReceipt) {
    setBusyReceiptId(receipt.id);
    setError(null);
    try {
      const blob = await fetchReceiptPdfBlob(receipt.downloadUrl);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = receipt.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not download PDF.");
    } finally {
      setBusyReceiptId(null);
    }
  }

  async function handleNativeShare(receipt: GeneratedReceipt) {
    setBusyReceiptId(receipt.id);
    setError(null);
    try {
      const blob = await fetchReceiptPdfBlob(receipt.downloadUrl);
      const file = new File([blob], receipt.fileName, { type: "application/pdf" });
      if (canShareFiles() && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Individual Split Share Statement",
          text: `Your individual share is ${formatCurrency(splitShareAmount)} (Total: ${formatCurrency(totalAmount)} across ${expenseCount} ${expenseCount === 1 ? "expense" : "expenses"}).`,
          files: [file],
        });
      } else {
        await handleDownload(receipt);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Could not share PDF file.");
    } finally {
      setBusyReceiptId(null);
    }
  }

  function buildShareText(receipt: GeneratedReceipt): string {
    const absUrl = getAbsoluteReceiptUrl(receipt.downloadUrl);
    const entryLabel = expenseCount === 1 ? "expense" : "expenses";
    const base = `FlatWallet PDF Statement: Your individual share is ${formatCurrency(splitShareAmount)} (Total: ${formatCurrency(totalAmount)} across ${expenseCount} ${entryLabel}).`;
    const notePart = note.trim() ? ` Note: ${note.trim()}` : "";
    return `${base}${notePart} Download PDF: ${absUrl}`;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        className="flex max-h-[92svh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between border-b border-black/5 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-harbor">
              {result ? "PDFs ready" : "Share PDF receipt"}
            </p>
            <h2 id="share-modal-title" className="mt-1 text-xl font-semibold tracking-tight text-ink">
              {result ? "Individual Share Statements" : "Generate & send expense PDF"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-stone-100 hover:text-ink"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <div className="rounded-2xl border border-teal-800/15 bg-teal-50/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-500">
              <FileText className="size-3.5 text-harbor" aria-hidden="true" />
              Statement summary
            </p>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-slate-600">Individual share per user</p>
                <p className="text-2xl font-semibold text-harbor">
                  {formatCurrency(result ? result.splitShareAmount : splitShareAmount)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-600">
                  Total ({result ? result.expenseCount : expenseCount}{" "}
                  {(result ? result.expenseCount : expenseCount) === 1 ? "expense" : "expenses"})
                </p>
                <p className="text-sm font-semibold text-ink">
                  {formatCurrency(result ? result.totalAmount : totalAmount)}
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Each PDF lists every expense with category, date, payer, amount, split count, and individual share.
            </p>
          </div>

          {error ? <Alert onDismiss={() => setError(null)}>{error}</Alert> : null}

          {!result ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <Users className="size-4 text-harbor" aria-hidden="true" />
                    Select users ({selected.length}/{users.length})
                  </p>
                  {users.length > 0 ? (
                    <button
                      type="button"
                      onClick={toggleAll}
                      className="text-xs font-semibold text-harbor hover:underline"
                    >
                      {allSelected ? "Clear all" : "Select all"}
                    </button>
                  ) : null}
                </div>

                {loading ? (
                  <p className="mt-3 rounded-xl border border-dashed border-black/10 bg-stone-50 p-4 text-center text-sm text-slate-500">
                    Loading users...
                  </p>
                ) : users.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-black/10 bg-stone-50 p-4 text-center text-sm text-slate-500">
                    No logged-in users found.
                  </p>
                ) : (
                  <ul className="mt-2 max-h-56 divide-y divide-black/5 overflow-y-auto rounded-2xl border border-black/10 bg-stone-50/40">
                    {users.map((user) => {
                      const checked = selected.includes(user.phoneNumber);
                      const display = formatPhoneDisplay(user.phoneNumber);
                      const lastSeen = new Intl.DateTimeFormat("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(user.lastLoginAt));
                      return (
                        <li key={user.phoneNumber}>
                          <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition hover:bg-teal-50/50">
                            <span className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleUser(user.phoneNumber)}
                                className="size-4 rounded border-slate-300 text-harbor accent-teal-700"
                              />
                              <span>
                                <span className="block text-sm font-medium text-ink">{display}</span>
                                <span className="block text-xs text-slate-500">
                                  Last login: {lastSeen}
                                </span>
                              </span>
                            </span>
                            {checked ? <Check className="size-4 text-harbor" aria-hidden="true" /> : null}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <label htmlFor="share-note" className="text-sm font-medium text-slate-700">
                  Note <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="share-note"
                  rows={2}
                  maxLength={200}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="e.g. Please pay your share via UPI by Friday"
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-harbor focus:ring-4 focus:ring-teal-800/10"
                />
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Generated {result.generatedCount} individual PDF{" "}
                    {result.generatedCount === 1 ? "receipt" : "receipts"}.
                  </p>
                  {result.smsSentCount > 0 ? (
                    <p className="mt-0.5 text-xs text-emerald-800">
                      SMS notification dispatched to {result.smsSentCount} user
                      {result.smsSentCount === 1 ? "" : "s"}.
                    </p>
                  ) : null}
                  {result.smsNotice ? (
                    <p className="mt-0.5 text-xs text-emerald-800">{result.smsNotice}</p>
                  ) : null}
                </div>
              </div>

              <ul className="divide-y divide-black/5 rounded-2xl border border-black/10 bg-stone-50/40">
                {result.receipts.map((receipt) => {
                  const encodedText = encodeURIComponent(buildShareText(receipt));
                  const busy = busyReceiptId === receipt.id;
                  return (
                    <li key={receipt.id} className="space-y-2.5 px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {formatPhoneDisplay(receipt.recipientPhone)}
                          </p>
                          <p className="truncate text-xs text-slate-500">{receipt.fileName}</p>
                        </div>
                        {receipt.smsSent ? (
                          <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                            SMS sent
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-medium text-harbor">
                            PDF ready
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDownload(receipt)}
                          className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          Download PDF
                        </button>
                        {canShareFiles() ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleNativeShare(receipt)}
                            className="inline-flex items-center gap-1 rounded-lg bg-harbor px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-harbor-dark disabled:opacity-60"
                          >
                            <Share2 className="size-3.5" aria-hidden="true" />
                            Share PDF
                          </button>
                        ) : null}
                        <a
                          href={`https://wa.me/${toWaNumber(receipt.recipientPhone)}?text=${encodedText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                        >
                          <MessageCircle className="size-3.5" aria-hidden="true" />
                          WhatsApp
                        </a>
                        <a
                          href={`sms:${receipt.recipientPhone}?body=${encodedText}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-stone-100"
                        >
                          <MessageSquare className="size-3.5" aria-hidden="true" />
                          SMS
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-black/5 px-6 py-4 sm:flex-row sm:justify-end">
          {!result ? (
            <>
              <Button type="button" variant="secondary" onClick={onClose} className="sm:w-auto sm:px-6">
                Cancel
              </Button>
              <Button
                type="button"
                disabled={selected.length === 0 || generating}
                onClick={() => void handleGenerateAndSend()}
                className="sm:w-auto sm:px-6"
              >
                <FileText className="size-4" aria-hidden="true" />
                {generating ? "Generating PDFs..." : `Generate & Send PDF (${selected.length})`}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setResult(null)}
                className="sm:w-auto sm:px-5"
              >
                Select different users
              </Button>
              <Button type="button" onClick={onClose} className="sm:w-auto sm:px-6">
                Done
              </Button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
