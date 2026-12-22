import { describe, expect, it } from "vitest";
import {
  findCountry,
  formatPhoneDisplay,
  isValidE164,
  normalizeInvitationPhone,
  toE164,
  validatePhone,
} from "./phoneValidation.ts";

const india = findCountry("IN");
const unitedStates = findCountry("US");

describe("phone validation", () => {
  it("accepts a 10-digit Indian mobile number and builds E.164", () => {
    expect(india).toBeDefined();
    if (!india) return;
    expect(validatePhone(india, "98765 43210")).toBeNull();
    expect(toE164(india.dial, "98765-43210")).toBe("+919876543210");
    expect(isValidE164("+919876543210")).toBe(true);
  });

  it("rejects Indian numbers that are not mobile numbers", () => {
    expect(india).toBeDefined();
    if (!india) return;
    expect(validatePhone(india, "1234567890")).toMatch(/valid India mobile number/i);
    expect(validatePhone(india, "98765")).toMatch(/10-digit/);
  });

  it("requires a national number", () => {
    expect(india).toBeDefined();
    if (!india) return;
    expect(validatePhone(india, "   ")).toBe("Enter your mobile number.");
  });

  it("validates another country and rejects numbers that are not E.164", () => {
    expect(unitedStates).toBeDefined();
    if (!unitedStates) return;
    expect(validatePhone(unitedStates, "2025550143")).toBeNull();
    expect(toE164("+91", "987654321098765")).not.toMatch(/^\+[1-9]\d{7,14}$/);
    expect(isValidE164("9876543210")).toBe(false);
    expect(isValidE164("+012345678")).toBe(false);
  });

  it("formats a known number for display", () => {
    expect(formatPhoneDisplay("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhoneDisplay("+441234567890")).toBe("+44 12345 67890");
  });

  it("normalizes Indian invite numbers and accepts international E.164 values", () => {
    expect(normalizeInvitationPhone("8897592292")).toBe("+918897592292");
    expect(normalizeInvitationPhone("91 88975 92292")).toBe("+918897592292");
    expect(normalizeInvitationPhone("+1 (202) 555-0143")).toBe("+12025550143");
    expect(normalizeInvitationPhone("1234567890")).toBeNull();
    expect(normalizeInvitationPhone("+012345678")).toBeNull();
  });
});
