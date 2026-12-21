import { describe, expect, it } from "vitest";
import {
  emptyOtp,
  isCompleteOtp,
  otpFromSlots,
  otpSlots,
  otpValidationMessage,
  sanitizeOtp,
} from "./otpValidation.ts";

describe("OTP validation", () => {
  it("keeps only six digits", () => {
    expect(sanitizeOtp("12ab3456789")).toBe("123456");
    expect(isCompleteOtp("123456")).toBe(true);
    expect(isCompleteOtp("12345")).toBe(false);
    expect(isCompleteOtp("12345a")).toBe(false);
  });

  it("preserves empty slots so a middle digit does not shift", () => {
    const slots = otpSlots(emptyOtp());
    slots[0] = "1";
    slots[2] = "3";
    const stored = otpFromSlots(slots);
    expect(otpSlots(stored)).toEqual(["1", "", "3", "", "", ""]);
    expect(isCompleteOtp(stored)).toBe(false);
    expect(otpValidationMessage(stored)).toBe("Enter all 6 digits.");
  });

  it("accepts a complete code and explains an empty one", () => {
    expect(otpValidationMessage("123456")).toBeNull();
    expect(otpValidationMessage("      ")).toBe("Enter the 6-digit code.");
  });
});
