export type OtpRequestPayload = {
  phoneNumber: string;
};

export type OtpRequestResponse = {
  message: string;
};

export type VerifyOtpPayload = {
  phoneNumber: string;
  otp: string;
};

export type AuthResponse = {
  accessToken: string;
  tokenType: string;
};

export type PendingPhone = {
  e164: string;
  countryIso: string;
  nationalNumber: string;
};

export type SessionNotice = string | null;
