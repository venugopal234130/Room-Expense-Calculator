export type Country = {
  iso: string;
  name: string;
  dial: string;
  minLength: number;
  maxLength: number;
  hint: string;
  mobilePattern?: RegExp;
};

export const COUNTRIES: readonly Country[] = [
  {
    iso: "IN",
    name: "India",
    dial: "+91",
    minLength: 10,
    maxLength: 10,
    hint: "10-digit mobile number",
    mobilePattern: /^[6-9]\d{9}$/,
  },
  {
    iso: "US",
    name: "United States",
    dial: "+1",
    minLength: 10,
    maxLength: 10,
    hint: "10-digit number",
  },
  {
    iso: "GB",
    name: "United Kingdom",
    dial: "+44",
    minLength: 10,
    maxLength: 10,
    hint: "10 digits without the leading 0",
  },
  {
    iso: "AE",
    name: "United Arab Emirates",
    dial: "+971",
    minLength: 8,
    maxLength: 9,
    hint: "mobile number without the leading 0",
  },
  {
    iso: "SG",
    name: "Singapore",
    dial: "+65",
    minLength: 8,
    maxLength: 8,
    hint: "8-digit number",
  },
  {
    iso: "AU",
    name: "Australia",
    dial: "+61",
    minLength: 9,
    maxLength: 9,
    hint: "9 digits without the leading 0",
  },
  {
    iso: "CA",
    name: "Canada",
    dial: "+1",
    minLength: 10,
    maxLength: 10,
    hint: "10-digit number",
  },
  {
    iso: "DE",
    name: "Germany",
    dial: "+49",
    minLength: 10,
    maxLength: 11,
    hint: "number without the leading 0",
  },
  {
    iso: "FR",
    name: "France",
    dial: "+33",
    minLength: 9,
    maxLength: 9,
    hint: "9 digits without the leading 0",
  },
  {
    iso: "JP",
    name: "Japan",
    dial: "+81",
    minLength: 10,
    maxLength: 10,
    hint: "number without the leading 0",
  },
  {
    iso: "BR",
    name: "Brazil",
    dial: "+55",
    minLength: 10,
    maxLength: 11,
    hint: "area code and number",
  },
  {
    iso: "ZA",
    name: "South Africa",
    dial: "+27",
    minLength: 9,
    maxLength: 9,
    hint: "9 digits without the leading 0",
  },
];

export const DEFAULT_COUNTRY_ISO = "IN";

const E164_PATTERN = /^\+[1-9]\d{7,14}$/;

export function findCountry(iso: string): Country | undefined {
  return COUNTRIES.find((country) => country.iso === iso);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function toE164(dial: string, nationalNumber: string): string {
  return `${dial}${digitsOnly(nationalNumber)}`;
}

export function validatePhone(
  country: Country,
  nationalNumber: string,
): string | null {
  const national = digitsOnly(nationalNumber);
  if (!national) {
    return "Enter your mobile number.";
  }
  if (national.length < country.minLength || national.length > country.maxLength) {
    return `Enter a valid ${country.name} number (${country.hint}).`;
  }
  if (country.mobilePattern && !country.mobilePattern.test(national)) {
    return `Enter a valid ${country.name} mobile number.`;
  }
  const e164 = toE164(country.dial, national);
  if (!E164_PATTERN.test(e164)) {
    return "Enter a valid mobile number in international format.";
  }
  return null;
}

export function isValidE164(phoneNumber: string): boolean {
  return E164_PATTERN.test(phoneNumber);
}

export function normalizeInvitationPhone(value: string): string | null {
  const trimmed = value.trim();
  const digits = digitsOnly(trimmed);

  if (trimmed.startsWith("+")) {
    const e164 = `+${digits}`;
    return isValidE164(e164) ? e164 : null;
  }
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

export function formatPhoneDisplay(e164: string): string {
  const country = COUNTRIES.find((item) => {
    if (!e164.startsWith(item.dial)) return false;
    const nationalLength = e164.length - item.dial.length;
    return nationalLength >= item.minLength && nationalLength <= item.maxLength;
  });
  if (!country) return e164;
  const national = e164.slice(country.dial.length);
  if (national.length === 10) {
    return `${country.dial} ${national.slice(0, 5)} ${national.slice(5)}`;
  }
  return `${country.dial} ${national}`;
}
