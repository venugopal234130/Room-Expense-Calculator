import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  COUNTRIES,
  DEFAULT_COUNTRY_ISO,
  findCountry,
  formatPhoneDisplay,
  toE164,
  validatePhone,
} from "../../utils/phoneValidation.ts";
import { Button } from "../common/Button.tsx";

const phoneSchema = z
  .object({
    countryIso: z.string().min(2, "Select a country code."),
    nationalNumber: z.string(),
  })
  .superRefine((value, context) => {
    const country = findCountry(value.countryIso);
    if (!country) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["countryIso"],
        message: "Select a country code.",
      });
      return;
    }
    const message = validatePhone(country, value.nationalNumber);
    if (message) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["nationalNumber"],
        message,
      });
    }
  });

type PhoneFormValues = z.infer<typeof phoneSchema>;

type PhoneFormProps = {
  initialCountryIso?: string;
  initialNationalNumber?: string;
  submitting: boolean;
  onSubmit: (value: { e164: string; countryIso: string; nationalNumber: string }) => Promise<void>;
};

export function PhoneForm({
  initialCountryIso = DEFAULT_COUNTRY_ISO,
  initialNationalNumber = "",
  submitting,
  onSubmit,
}: PhoneFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneSchema),
    defaultValues: {
      countryIso: initialCountryIso,
      nationalNumber: initialNationalNumber,
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const countryIso = watch("countryIso");
  const nationalNumber = watch("nationalNumber");
  const country = findCountry(countryIso) ?? findCountry(DEFAULT_COUNTRY_ISO)!;
  const preview = useMemo(() => {
    if (validatePhone(country, nationalNumber)) return null;
    return formatPhoneDisplay(toE164(country.dial, nationalNumber));
  }, [country, nationalNumber]);

  const nationalError = errors.nationalNumber?.message;
  const describedBy = nationalError ? "phone-error" : preview ? "phone-preview" : undefined;

  return (
    <form
      className="mt-8 space-y-5"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        const selected = findCountry(values.countryIso);
        if (!selected) return;
        const national = values.nationalNumber.replace(/\D/g, "");
        await onSubmit({
          e164: toE164(selected.dial, national),
          countryIso: selected.iso,
          nationalNumber: national,
        });
      })}
    >
      <div>
        <label htmlFor="nationalNumber" className="text-sm font-medium text-slate-700">
          Mobile number
        </label>
        <div
          className={`mt-2 flex overflow-hidden rounded-2xl border bg-white transition focus-within:border-harbor focus-within:ring-4 focus-within:ring-teal-800/10 ${
            nationalError ? "border-rose-300" : "border-black/10"
          }`}
        >
          <label className="sr-only" htmlFor="countryIso">
            Country code
          </label>
          <select
            id="countryIso"
            className="max-w-[42%] border-r border-black/10 bg-stone-50 px-3 text-sm outline-none"
            {...register("countryIso")}
          >
            {COUNTRIES.map((item) => (
              <option key={item.iso} value={item.iso}>
                {item.name} ({item.dial})
              </option>
            ))}
          </select>
          <input
            id="nationalNumber"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="9876543210"
            aria-invalid={nationalError ? true : undefined}
            aria-describedby={describedBy}
            className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-slate-400"
            {...register("nationalNumber")}
          />
        </div>
        {nationalError ? (
          <p id="phone-error" className="mt-2 text-sm text-rose-700">
            {nationalError}
          </p>
        ) : preview ? (
          <p id="phone-preview" className="mt-2 text-sm text-slate-500">
            We&apos;ll text a code to {preview}.
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate-500">{country.hint}. India (+91) is selected by default.</p>
        )}
      </div>
      <Button type="submit" loading={submitting} loadingLabel="Sending OTP" disabled={submitting}>
        Send OTP
      </Button>
    </form>
  );
}
