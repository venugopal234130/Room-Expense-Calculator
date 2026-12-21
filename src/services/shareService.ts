import { api } from "./api.ts";

export type LoggedInUser = {
  phoneNumber: string;
  lastLoginAt: string;
};

export type GeneratedReceipt = {
  id: string;
  recipientPhone: string;
  fileName: string;
  downloadUrl: string;
  smsSent: boolean;
  createdAt: string;
};

export type SharePdfResult = {
  generatedCount: number;
  smsSentCount: number;
  totalAmount: number;
  splitShareAmount: number;
  expenseCount: number;
  receipts: GeneratedReceipt[];
  smsNotice: string | null;
};

export async function listLoggedInUsers(): Promise<LoggedInUser[]> {
  const { data } = await api.get<LoggedInUser[]>("/api/share/users");
  return data;
}

export async function generateAndSendPdfs(
  recipientPhones: string[],
  note: string,
): Promise<SharePdfResult> {
  const { data } = await api.post<SharePdfResult>("/api/share/send-pdf", {
    recipientPhones,
    note,
  });
  return data;
}

export function getAbsoluteReceiptUrl(downloadUrl: string): string {
  const base = (api.defaults.baseURL || "http://localhost:8080").replace(/\/$/, "");
  return `${base}${downloadUrl}`;
}

export async function fetchReceiptPdfBlob(downloadUrl: string): Promise<Blob> {
  const { data } = await api.get<Blob>(downloadUrl, { responseType: "blob" });
  return data;
}
