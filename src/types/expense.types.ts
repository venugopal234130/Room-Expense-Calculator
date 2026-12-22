export const EXPENSE_CATEGORIES = [
  "Room Rent",
  "Electricity",
  "Water",
  "Wi-Fi / Internet",
  "Groceries",
  "Gas / Cylinder",
  "Maintenance",
  "Cleaning / Maid",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_MODES = ["UPI", "Cash", "Bank Transfer", "Card", "Other"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const EXPENSE_STATUSES = ["Paid", "Pending", "Partially Paid"] as const;
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export type ExpenseReceipt = {
  name: string;
  size: number;
  type: string;
  previewUrl: string;
};

export type ExpenseSplitType = "EQUAL" | "CUSTOM" | "LEGACY";

export type ExpenseSplit = {
  userId: string;
  phoneNumber: string;
  shareAmount: number;
};

export type Expense = {
  id: string;
  groupId?: string;
  createdByUserId?: string | null;
  paidByUserId?: string | null;
  category: ExpenseCategory;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paidBy: string;
  splitAmong: number;
  splitType?: ExpenseSplitType;
  splits?: ExpenseSplit[];
  paymentMode: PaymentMode;
  status: ExpenseStatus;
  notes: string;
  receipt: ExpenseReceipt | null;
  createdAt: string;
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}
