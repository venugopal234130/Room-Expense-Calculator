export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 60;

export function emptyOtp(): string {
  return " ".repeat(OTP_LENGTH);
}

export function otpSlots(value: string): string[] {
  const padded = `${value}${" ".repeat(OTP_LENGTH)}`.slice(0, OTP_LENGTH);
  return Array.from(padded, (character) => (character === " " ? "" : character));
}

export function otpFromSlots(slots: readonly string[]): string {
  return Array.from({ length: OTP_LENGTH }, (_, index) => {
    const slot = slots[index] ?? "";
    return /^\d$/.test(slot) ? slot : " ";
  }).join("");
}

export function sanitizeOtp(value: string): string {
  return value.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

export function isCompleteOtp(value: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(value);
}

export function otpValidationMessage(value: string): string | null {
  const compact = value.replace(/ /g, "");
  if (isCompleteOtp(value)) return null;
  if (!compact) return "Enter the 6-digit code.";
  if (/\D/.test(compact)) return "Use digits only.";
  return "Enter all 6 digits.";
}
