import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { describe, expect, it } from "vitest";
import { ApiError, toApiError } from "./api.ts";

function httpError(status: number, data: unknown, code?: string): AxiosError {
  const error = new AxiosError("request failed", code);
  if (status > 0) {
    error.response = {
      status,
      data,
      statusText: "Error",
      headers: {},
      config: {} as InternalAxiosRequestConfig,
    };
  }
  return error;
}

describe("API error mapping", () => {
  it("maps transport failures", () => {
    expect(toApiError(httpError(0, null, AxiosError.ERR_NETWORK)).kind).toBe("network");
    expect(toApiError(httpError(0, null, AxiosError.ECONNABORTED)).kind).toBe("timeout");
  });

  it("maps invalid, expired, and cooldown responses from the backend", () => {
    const invalid = toApiError(httpError(500, { message: "Invalid or expired OTP" }));
    const cooldown = toApiError(
      httpError(500, { message: "Please wait before requesting another OTP" }),
    );
    expect(invalid.kind).toBe("invalid_otp");
    expect(invalid.message).toMatch(/invalid or has expired/i);
    expect(cooldown.kind).toBe("rate_limit");
    expect(cooldown.message).toMatch(/wait before requesting/i);
  });

  it("prefers field validation messages and session expiry", () => {
    const validation = toApiError(
      httpError(400, {
        message: "Validation failed",
        errors: [{ field: "phoneNumber", defaultMessage: "Use E.164 format, e.g. +919876543210" }],
      }),
    );
    const expired = toApiError(httpError(401, {}));
    expect(validation.kind).toBe("validation");
    expect(validation.message).toMatch(/country code/i);
    expect(expired.kind).toBe("unauthorized");
    expect(expired.message).toMatch(/session has expired/i);
  });

  it("hides unexpected server failures", () => {
    const failure = toApiError(httpError(500, { message: "Could not open JDBC Connection" }));
    expect(failure.kind).toBe("server");
    expect(failure.message).not.toMatch(/JDBC/);
  });

  it("preserves group conflict and expiration messages", () => {
    const conflict = toApiError(
      httpError(409, { message: "A pending invitation already exists for this phone number" }),
    );
    const expired = toApiError(httpError(410, { message: "This invitation has expired" }));

    expect(conflict.message).toMatch(/pending invitation already exists/i);
    expect(expired.message).toMatch(/invitation has expired/i);
  });

  it("passes through an existing API error", () => {
    const original = new ApiError("Already mapped", "unknown", 418);
    expect(toApiError(original)).toBe(original);
  });
});
