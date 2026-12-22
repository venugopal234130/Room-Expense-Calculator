import type { Expense, ExpenseSplitType } from "../types/expense.types.ts";
import type { ExpenseFormValues } from "../utils/expenseValidation.ts";
import { api } from "./api.ts";

export type GroupExpenseSplit = {
  userId: string;
  shareAmount: number;
};

export type GroupExpenseOptions = {
  paidByUserId: string;
  splitType: Exclude<ExpenseSplitType, "LEGACY">;
  splits: GroupExpenseSplit[];
};

function expensesPath(groupId?: string): string {
  return groupId ? `/api/groups/${groupId}/expenses` : "/api/expenses";
}

function groupPayload(
  values: ExpenseFormValues,
  options?: GroupExpenseOptions,
  clearReceipt = false,
) {
  if (!options) return { ...values, notes: values.notes ?? "", clearReceipt };
  const { paidBy: _paidBy, splitAmong: _splitAmong, ...expense } = values;
  return {
    ...expense,
    notes: values.notes ?? "",
    paidByUserId: options.paidByUserId,
    splitType: options.splitType,
    splits: options.splits,
    clearReceipt,
  };
}

export async function listExpenses(groupId?: string): Promise<Expense[]> {
  const { data } = await api.get<Expense[]>(expensesPath(groupId));
  return data;
}

export async function createExpense(
  values: ExpenseFormValues,
  groupId?: string,
  options?: GroupExpenseOptions,
): Promise<Expense> {
  const { data } = await api.post<Expense>(
    expensesPath(groupId),
    groupPayload(values, options),
  );
  return data;
}

export async function updateExpense(
  id: string,
  values: ExpenseFormValues,
  clearReceipt = false,
  groupId?: string,
  options?: GroupExpenseOptions,
): Promise<Expense> {
  const { data } = await api.put<Expense>(
    `${expensesPath(groupId)}/${id}`,
    groupPayload(values, options, clearReceipt),
  );
  return data;
}

export async function deleteExpense(id: string, groupId?: string): Promise<void> {
  await api.delete(`${expensesPath(groupId)}/${id}`);
}

export async function uploadExpenseReceipt(
  id: string,
  file: File,
  groupId?: string,
): Promise<Expense> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<Expense>(`${expensesPath(groupId)}/${id}/receipt`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function fetchReceiptBlobUrl(previewUrl: string): Promise<string> {
  const { data } = await api.get<Blob>(previewUrl, { responseType: "blob" });
  return URL.createObjectURL(data);
}
