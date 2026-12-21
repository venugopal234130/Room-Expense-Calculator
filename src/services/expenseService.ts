import type { Expense } from "../types/expense.types.ts";
import type { ExpenseFormValues } from "../utils/expenseValidation.ts";
import { api } from "./api.ts";

export async function listExpenses(): Promise<Expense[]> {
  const { data } = await api.get<Expense[]>("/api/expenses");
  return data;
}

export async function createExpense(values: ExpenseFormValues): Promise<Expense> {
  const { data } = await api.post<Expense>("/api/expenses", {
    ...values,
    notes: values.notes ?? "",
  });
  return data;
}

export async function updateExpense(
  id: string,
  values: ExpenseFormValues,
  clearReceipt = false,
): Promise<Expense> {
  const { data } = await api.put<Expense>(`/api/expenses/${id}`, {
    ...values,
    notes: values.notes ?? "",
    clearReceipt,
  });
  return data;
}

export async function deleteExpense(id: string): Promise<void> {
  await api.delete(`/api/expenses/${id}`);
}

export async function uploadExpenseReceipt(id: string, file: File): Promise<Expense> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<Expense>(`/api/expenses/${id}/receipt`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function fetchReceiptBlobUrl(previewUrl: string): Promise<string> {
  const { data } = await api.get<Blob>(previewUrl, { responseType: "blob" });
  return URL.createObjectURL(data);
}
