"use client";

import { useState, type FormEvent } from "react";
import { clsx } from "clsx";
import { Briefcase, House, LocateFixed, MapPin } from "lucide-react";
import { saveAddress } from "@/actions/addresses";
import { lookupAddressFromLocation } from "@/actions/location";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/hooks/use-action";
import { LOCATION_PROBLEM_MESSAGES, readCurrentPosition } from "@/lib/browser-location";
import { addressInput } from "@/lib/validation";

export type AddressFormValues = {
  id?: string;
  label: "Home" | "Work" | "Other";
  fullName: string;
  phone: string;
  line1: string;
  landmark: string;
  locality: string;
  city: string;
  pincode: string;
};

type TextKey = "fullName" | "phone" | "line1" | "landmark" | "locality" | "city" | "pincode";

const LABELS = [
  { value: "Home", icon: House },
  { value: "Work", icon: Briefcase },
  { value: "Other", icon: MapPin },
] as const;

const FIELDS: Array<{
  key: TextKey;
  label: string;
  placeholder: string;
  required: boolean;
  autoComplete: string;
  inputMode?: "text" | "tel" | "numeric";
  maxLength?: number;
  hint?: string;
}> = [
  { key: "fullName", label: "Full name", placeholder: "e.g. Ravi Kumar", required: true, autoComplete: "name" },
  {
    key: "phone",
    label: "Mobile number",
    placeholder: "10-digit number",
    required: true,
    autoComplete: "tel-national",
    inputMode: "tel",
    hint: "The rider calls this number if needed.",
  },
  { key: "line1", label: "House, flat or building", placeholder: "e.g. Flat 302, Sai Apartments", required: true, autoComplete: "address-line1" },
  { key: "landmark", label: "Landmark (optional)", placeholder: "e.g. Opposite the temple", required: false, autoComplete: "off" },
  { key: "locality", label: "Area or street", placeholder: "e.g. MG Road", required: true, autoComplete: "address-level3" },
  { key: "city", label: "City", placeholder: "e.g. Bengaluru", required: true, autoComplete: "address-level2" },
  {
    key: "pincode",
    label: "Pincode",
    placeholder: "6 digits",
    required: true,
    autoComplete: "postal-code",
    inputMode: "numeric",
    maxLength: 6,
    hint: "We deliver only to pincodes we serve.",
  },
];

type Errors = Partial<Record<keyof AddressFormValues, string>>;

// One form for checkout and the account page. Values are checked with the same schema the server uses.
export function AddressForm({
  formId,
  initial,
  defaultName,
  defaultPhone,
  onSaved,
  onCancel,
  submitLabel = "Save address",
}: {
  formId: string;
  initial?: Partial<AddressFormValues>;
  defaultName?: string;
  defaultPhone?: string;
  onSaved: (id: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const [values, setValues] = useState<AddressFormValues>({
    id: initial?.id,
    label: initial?.label ?? "Home",
    fullName: initial?.fullName ?? defaultName ?? "",
    phone: initial?.phone ?? defaultPhone ?? "",
    line1: initial?.line1 ?? "",
    landmark: initial?.landmark ?? "",
    locality: initial?.locality ?? "",
    city: initial?.city ?? "",
    pincode: initial?.pincode ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [locating, setLocating] = useState(false);
  const { run, pending } = useRunAction();
  const toast = useToast();

  const setText = (key: TextKey, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  // Fills the area, city, pincode and landmark from the phone's position. The house or flat is always typed by the customer.
  const fillFromLocation = async () => {
    setLocating(true);
    const position = await readCurrentPosition();
    if (!position.ok) {
      setLocating(false);
      toast.show(LOCATION_PROBLEM_MESSAGES[position.problem], "error");
      return;
    }
    const result = await lookupAddressFromLocation({ lat: position.lat, lng: position.lng });
    setLocating(false);
    if (!result.ok) {
      toast.show(result.error, "error");
      return;
    }
    const found = result.data;
    setValues((current) => ({
      ...current,
      line1: found.line1 || current.line1,
      locality: found.locality || current.locality,
      city: found.city || current.city,
      landmark: found.landmark || current.landmark,
      pincode: found.pincode,
    }));
    setErrors({});
    toast.show("Address filled in. Check it and add your house or flat number.", "success");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = addressInput.safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && key in values && !next[key as keyof AddressFormValues]) {
          next[key as keyof AddressFormValues] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    run(() => saveAddress(parsed.data), {
      success: "Address saved",
      onSuccess: (data) => onSaved(data.id),
    });
  };

  return (
    <form id={formId} onSubmit={submit} noValidate className="space-y-5">
      <div>
        <Button type="button" variant="secondary" size="lg" block pending={locating} onClick={fillFromLocation} icon={<LocateFixed className="h-5 w-5" aria-hidden />}>
          Fill from my current location
        </Button>
        <p className="mt-2 text-center text-sm text-stone-500">Fills the area, city, pincode and landmark. Add your house or flat yourself.</p>
      </div>

      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-stone-800">Save this address as</legend>
        <div className="grid grid-cols-3 gap-2">
          {LABELS.map((option) => {
            const active = values.label === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setValues((current) => ({ ...current, label: option.value }))}
                className={clsx(
                  "flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-bold ring-1 transition active:scale-95",
                  active ? "bg-brand-50 text-brand-800 ring-2 ring-brand-500" : "bg-white text-stone-700 ring-stone-200 hover:ring-stone-300",
                )}
              >
                <option.icon className="h-5 w-5" aria-hidden />
                {option.value}
              </button>
            );
          })}
        </div>
      </fieldset>

      {FIELDS.map((field) => {
        const id = `${formId}-${field.key}`;
        return (
          <Field
            key={field.key}
            label={field.label}
            htmlFor={id}
            required={field.required}
            error={errors[field.key]}
            hint={field.hint}
          >
            <Input
              id={id}
              name={field.key}
              value={values[field.key]}
              placeholder={field.placeholder}
              autoComplete={field.autoComplete}
              inputMode={field.inputMode}
              maxLength={field.maxLength}
              invalid={Boolean(errors[field.key])}
              onChange={(event) => setText(field.key, event.target.value)}
            />
          </Field>
        );
      })}

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={pending} className="sm:order-first">
            Cancel
          </Button>
        )}
        <Button type="submit" size="lg" pending={pending} className="flex-1 sm:flex-none">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
