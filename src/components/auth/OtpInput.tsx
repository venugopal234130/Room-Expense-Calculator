import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import {
  OTP_LENGTH,
  otpFromSlots,
  otpSlots,
  sanitizeOtp,
} from "../../utils/otpValidation.ts";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
};

export function OtpInput({ value, onChange, disabled = false, invalid = false }: OtpInputProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const slots = otpSlots(value);

  function commit(nextSlots: string[], focusIndex: number) {
    onChange(otpFromSlots(nextSlots));
    inputs.current[Math.max(0, Math.min(focusIndex, OTP_LENGTH - 1))]?.focus();
  }

  function handleChange(index: number, raw: string) {
    const digits = sanitizeOtp(raw);
    if (!digits) {
      const next = [...slots];
      next[index] = "";
      commit(next, index);
      return;
    }
    const next = [...slots];
    digits.split("").forEach((digit, offset) => {
      if (index + offset < OTP_LENGTH) next[index + offset] = digit;
    });
    commit(next, Math.min(index + digits.length, OTP_LENGTH - 1));
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...slots];
      if (next[index]) {
        next[index] = "";
        commit(next, index);
        return;
      }
      if (index > 0) {
        next[index - 1] = "";
        commit(next, index - 1);
      }
      return;
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const pasted = event.clipboardData.getData("text");
    const digits = sanitizeOtp(pasted);
    if (!digits) return;
    event.preventDefault();
    const next = Array.from({ length: OTP_LENGTH }, () => "");
    digits.split("").forEach((digit, index) => {
      next[index] = digit;
    });
    commit(next, Math.min(digits.length, OTP_LENGTH) - 1);
  }

  return (
    <div
      role="group"
      aria-label="6-digit verification code"
      className="flex justify-between gap-2 sm:gap-3"
      onPaste={handlePaste}
    >
      {slots.map((slot, index) => (
        <input
          key={index}
          ref={(node) => {
            inputs.current[index] = node;
          }}
          value={slot}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={invalid || undefined}
          maxLength={index === 0 ? OTP_LENGTH : 1}
          className={`h-14 w-11 rounded-2xl border bg-white text-center text-xl font-semibold tracking-wide outline-none transition focus:border-harbor focus:ring-4 focus:ring-teal-800/10 disabled:bg-stone-50 sm:w-12 ${
            invalid ? "border-rose-300" : "border-black/10"
          }`}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onFocus={(event) => event.currentTarget.select()}
        />
      ))}
    </div>
  );
}
