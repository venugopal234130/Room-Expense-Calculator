export type ApiErrorKind =
  | "network"
  | "timeout"
  | "validation"
  | "unauthorized"
  | "invalid_otp"
  | "rate_limit"
  | "server"
  | "unknown";

export type BackendErrorBody = {
  message?: string;
  error?: string;
  errors?: Array<{
    defaultMessage?: string;
    field?: string;
  }>;
};
