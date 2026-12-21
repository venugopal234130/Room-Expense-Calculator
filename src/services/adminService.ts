import type { UserRole } from "../types/profile.types.ts";
import { api } from "./api.ts";

export type AdminOverview = {
  totalUsers: number;
  adminCount: number;
  totalExpenses: number;
  totalExpenseAmount: number;
  totalSplitShare: number;
  totalReceiptsGenerated: number;
  totalOtpChallenges: number;
};

export type AdminUserSummary = {
  phoneNumber: string;
  role: UserRole;
  createdAt: string;
  lastLoginAt: string;
  expenseCount: number;
  totalAddedAmount: number;
};

export type AdminReceiptSummary = {
  id: string;
  senderPhone: string;
  recipientPhone: string;
  totalAmount: number;
  splitShareAmount: number;
  expenseCount: number;
  note: string;
  fileName: string;
  downloadUrl: string;
  createdAt: string;
};

export type AdminOtpLog = {
  id: number;
  phoneNumber: string;
  failedAttempts: number;
  consumed: boolean;
  createdAt: string;
  expiresAt: string;
};

export async function getAdminOverview(): Promise<AdminOverview> {
  const { data } = await api.get<AdminOverview>("/api/admin/overview");
  return data;
}

export async function listAdminUsers(): Promise<AdminUserSummary[]> {
  const { data } = await api.get<AdminUserSummary[]>("/api/admin/users");
  return data;
}

export async function updateAdminUserRole(
  phoneNumber: string,
  role: UserRole,
): Promise<AdminUserSummary> {
  const { data } = await api.put<AdminUserSummary>("/api/admin/users/role", {
    phoneNumber,
    role,
  });
  return data;
}

export async function listAdminReceipts(): Promise<AdminReceiptSummary[]> {
  const { data } = await api.get<AdminReceiptSummary[]>("/api/admin/receipts");
  return data;
}

export async function deleteAdminReceipt(id: string): Promise<void> {
  await api.delete(`/api/admin/receipts/${id}`);
}

export async function listAdminOtpLogs(): Promise<AdminOtpLog[]> {
  const { data } = await api.get<AdminOtpLog[]>("/api/admin/otp-logs");
  return data;
}
