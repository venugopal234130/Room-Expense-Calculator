import { z } from "zod";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  PAYMENT_MODES,
} from "../types/expense.types.ts";

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_RECEIPT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const expenseFormSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES, {
    errorMap: () => ({ message: "Select an expense type." }),
  }),
  title: z
    .string()
    .trim()
    .min(2, "Enter a short title (at least 2 characters).")
    .max(80, "Keep the title under 80 characters."),
  amount: z.coerce
    .number({ invalid_type_error: "Enter a valid amount." })
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than 0.")
    .max(10_000_000, "Amount seems too large.")
    .refine((value) => Math.round(value * 100) === value * 100 || /^\d+(\.\d{1,2})?$/.test(String(value)), {
      message: "Use at most 2 decimal places.",
    }),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid expense date."),
  paidBy: z
    .string()
    .trim()
    .min(2, "Enter who paid for this expense.")
    .max(50, "Keep the name under 50 characters."),
  splitAmong: z.coerce
    .number({ invalid_type_error: "Enter the number of roommates." })
    .int("Must be a whole number.")
    .min(1, "Split among at least 1 person.")
    .max(50, "Maximum 50 roommates."),
  paymentMode: z.enum(PAYMENT_MODES, {
    errorMap: () => ({ message: "Select a payment mode." }),
  }),
  status: z.enum(EXPENSE_STATUSES, {
    errorMap: () => ({ message: "Select a payment status." }),
  }),
  notes: z.string().trim().max(300, "Keep notes under 300 characters."),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export function validateReceiptFile(file: File): string | null {
  if (!ALLOWED_RECEIPT_TYPES.includes(file.type as (typeof ALLOWED_RECEIPT_TYPES)[number])) {
    return "Upload a JPG, PNG, WEBP image or a PDF receipt.";
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return "Receipt file must be 5 MB or smaller.";
  }
  return null;
}
