import type { AuthResponse, OtpRequestResponse } from "../types/auth.types.ts";
import { api } from "./api.ts";

export async function requestOtp(phoneNumber: string): Promise<OtpRequestResponse> {
  const { data } = await api.post<OtpRequestResponse>("/api/auth/request-otp", { phoneNumber });
  return data;
}

export async function verifyOtp(phoneNumber: string, otp: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/verify-otp", {
    phoneNumber,
    otp,
  });
  return data;
}
