import MockAdapter from "axios-mock-adapter";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { requestOtp, verifyOtp } from "./authService.ts";
import { ApiError, api } from "./api.ts";
import { getProfile } from "./profileService.ts";
import { setAccessToken, setUnauthorizedHandler } from "./tokenStore.ts";

const mock = new MockAdapter(api);

describe("auth and profile API integration", () => {
  beforeEach(() => {
    mock.reset();
    setAccessToken(null);
  });

  afterAll(() => {
    mock.restore();
  });

  it("requests an OTP with the E.164 number", async () => {
    mock.onPost("/api/auth/request-otp").reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({ phoneNumber: "+919876543210" });
      expect(config.timeout).toBe(120_000);
      return [200, { message: "OTP sent if the number is eligible" }];
    });

    await expect(requestOtp("+919876543210")).resolves.toEqual({
      message: "OTP sent if the number is eligible",
    });
  });

  it("verifies an OTP and returns the access token contract", async () => {
    mock.onPost("/api/auth/verify-otp").reply((config) => {
      expect(JSON.parse(String(config.data))).toEqual({
        phoneNumber: "+919876543210",
        otp: "123456",
      });
      return [200, { accessToken: "header.payload.sig", tokenType: "Bearer" }];
    });

    await expect(verifyOtp("+919876543210", "123456")).resolves.toEqual({
      accessToken: "header.payload.sig",
      tokenType: "Bearer",
    });
  });

  it("surfaces invalid OTP and resend cooldown failures", async () => {
    mock.onPost("/api/auth/verify-otp").reply(500, { message: "Invalid or expired OTP" });
    await expect(verifyOtp("+919876543210", "000000")).rejects.toMatchObject({
      kind: "invalid_otp",
    });

    mock.onPost("/api/auth/request-otp").reply(500, {
      message: "Please wait before requesting another OTP",
    });
    await expect(requestOtp("+919876543210")).rejects.toMatchObject({ kind: "rate_limit" });
  });

  it("sends the bearer token and loads the profile", async () => {
    setAccessToken("header.payload.sig");
    mock.onGet("/api/me").reply((config) => {
      const header = config.headers?.Authorization ?? config.headers?.authorization;
      expect(header).toBe("Bearer header.payload.sig");
      return [
        200,
        { phoneNumber: "+919876543210", message: "User authenticated successfully" },
      ];
    });

    await expect(getProfile()).resolves.toEqual({
      phoneNumber: "+919876543210",
      message: "User authenticated successfully",
    });
  });

  it("clears the session handler path on 401 and reports network loss", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    mock.onGet("/api/me").reply(401, {});

    await expect(getProfile()).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();

    mock.onPost("/api/auth/request-otp").networkError();
    await expect(requestOtp("+919876543210")).rejects.toMatchObject({ kind: "network" });
  });
});
