"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, MapPin, PencilLine, XCircle } from "lucide-react";
import { setDeliveryPincode } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { UseLocationButton } from "@/components/layout/use-location-button";
import { useRunAction } from "@/hooks/use-action";

type CheckResult = { serviceable: boolean; etaMinutes: number | null; pincode: string };

// When a pincode is already saved, the server-side status is shown until the customer checks a new one.
export function DeliveryCheck({
  initialPincode,
  serviceable = true,
  etaMinutes = null,
  compact = false,
}: {
  initialPincode: string | null;
  serviceable?: boolean;
  etaMinutes?: number | null;
  compact?: boolean;
}) {
  const [value, setValue] = useState(initialPincode ?? "");
  const [editing, setEditing] = useState(!initialPincode);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const { run, pending } = useRunAction();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const pincode = value.trim();
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setError("Please type the 6 numbers of your pincode");
      return;
    }
    setError(null);
    run(() => setDeliveryPincode(pincode), {
      onSuccess: (data) => {
        setResult({ serviceable: data.serviceable, etaMinutes: data.etaMinutes, pincode });
        setEditing(false);
      },
      onError: (message) => setError(message),
    });
  };

  if (!editing && initialPincode) {
    const ok = result ? result.serviceable : serviceable;
    const eta = result ? result.etaMinutes : etaMinutes;
    return (
      <div className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-stone-200/70 sm:p-5">
        <span className={ok ? "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-700" : "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-100 text-red-700"}>
          {ok ? <CheckCircle2 className="h-6 w-6" aria-hidden /> : <XCircle className="h-6 w-6" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-black text-ink">{ok ? "Yes, we deliver to you!" : "Not yet in your area"}</p>
          <p className="text-sm text-stone-600">
            Pincode <strong className="tabular-nums">{initialPincode}</strong>
            {ok && eta !== null ? ` · about ${eta} minutes` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setValue(initialPincode);
            setEditing(true);
          }}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-brand-700 hover:bg-brand-50"
        >
          <PencilLine className="h-4 w-4" aria-hidden /> Change
        </button>
      </div>
    );
  }

  return (
    <div className={compact ? "" : "rounded-3xl bg-white p-5 shadow-lift ring-1 ring-black/5 sm:p-7"}>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <MapPin className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <p className="text-lg font-black text-ink">Do we deliver to you?</p>
          <p className="text-sm text-stone-600">Type your pincode to find out</p>
        </div>
      </div>

      <UseLocationButton
        className="mt-5"
        onFound={(found) => {
          setValue(found.pincode);
          setError(null);
          setResult({ serviceable: found.serviceable, etaMinutes: found.etaMinutes, pincode: found.pincode });
          setEditing(false);
        }}
      />
      <div className="my-4 flex items-center gap-3 text-xs font-bold tracking-wide text-stone-400 uppercase" aria-hidden>
        <span className="h-px flex-1 bg-stone-200" />
        or type it
        <span className="h-px flex-1 bg-stone-200" />
      </div>

      <form onSubmit={submit} noValidate className="flex gap-2">

        <label htmlFor="hero-pincode" className="sr-only">
          Pincode
        </label>
        <input
          id="hero-pincode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="560001"
          value={value}
          onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))}
          aria-invalid={Boolean(error) || undefined}
          className="h-14 min-w-0 flex-1 rounded-2xl border-2 border-stone-200 bg-stone-50 px-4 text-center text-xl font-black tracking-[0.2em] text-ink tabular-nums placeholder:text-stone-300 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 aria-[invalid=true]:border-red-400"
        />
        <Button type="submit" size="lg" pending={pending} className="h-14 shrink-0 px-6">
          Check
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-sm font-semibold text-red-600">
          <XCircle className="h-4 w-4" aria-hidden /> {error}
        </p>
      )}
    </div>
  );
}
