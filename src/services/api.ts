import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiErrorKind, BackendErrorBody } from "../types/api.types.ts";
import { getAccessToken, notifyUnauthorized } from "./tokenStore.ts";

const DEFAULT_BASE_URL = "http://localhost:8080";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(message: string, kind: ApiErrorKind, status?: number) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL,
  timeout: 60_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      notifyUnauthorized();
    }
    return Promise.reject(toApiError(error));
  },
);

function readBody(data: unknown): { message?: string; fieldMessage?: string } {
  if (!data || typeof data !== "object") return {};
  const body = data as BackendErrorBody;
  const fieldMessage = body.errors?.find((item) => item.defaultMessage)?.defaultMessage;
  return {
    message: typeof body.message === "string" ? body.message : undefined,
    fieldMessage,
  };
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (!axios.isAxiosError(error)) {
    return new ApiError("Something went wrong. Please try again.", "unknown");
  }

  if (error.code === AxiosError.ECONNABORTED || error.code === "ECONNABORTED") {
    return new ApiError("The request timed out. Please try again.", "timeout");
  }

  if (!error.response) {
    return new ApiError(
      "We could not reach the authentication service. Confirm it is running and try again.",
      "network",
    );
  }

  const status = error.response.status;
  const { message, fieldMessage } = readBody(error.response.data);
  const detail = fieldMessage ?? message ?? "";

  if (status === 401) {
    return new ApiError(
      "Your session has expired. Sign in again to continue.",
      "unauthorized",
      status,
    );
  }

  if (status === 403) {
    return new ApiError(
      "You do not have permission to perform this action.",
      "unauthorized",
      status,
    );
  }

  if (status === 404 || status === 409 || status === 410) {
    return new ApiError(
      detail || "The requested group resource is no longer available.",
      "unknown",
      status,
    );
  }

  if (/wait before requesting another otp/i.test(detail)) {
    return new ApiError("Please wait before requesting another code.", "rate_limit", status);
  }

  if (/invalid or expired otp/i.test(detail)) {
    return new ApiError(
      "That code is invalid or has expired. Request a new code and try again.",
      "invalid_otp",
      status,
    );
  }

  if (status === 429) {
    return new ApiError("Too many attempts. Please wait a moment and try again.", "rate_limit", status);
  }

  if (status === 400) {
    if (/e\.164|phone/i.test(detail)) {
      return new ApiError(
        "Enter a valid mobile number, including the country code.",
        "validation",
        status,
      );
    }
    if (/otp|size must be between 6 and 6/i.test(detail)) {
      return new ApiError("Enter the 6-digit code from your SMS.", "validation", status);
    }
    return new ApiError(
      fieldMessage || "Check the details you entered and try again.",
      "validation",
      status,
    );
  }

  if (status >= 500) {
    if ((status === 502 || status === 503) && message) {
      return new ApiError(message, "server", status);
    }
    return new ApiError(
      "The authentication service is temporarily unavailable. Please try again shortly.",
      "server",
      status,
    );
  }

  return new ApiError("Something went wrong. Please try again.", "unknown", status);
}
