"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, ChevronDown, MapPin, X, XCircle } from "lucide-react";
import { clearDeliveryPincode, setDeliveryPincode } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/hooks/use-action";
import { cn } from "@/lib/utils";
import { UseLocationButton } from "./use-location-button";

// Tapping the location pill opens a large, number-only sheet. Simple enough for anyone to use.
export function PincodeChip({ pincode, className, full = false }: { pincode: string | null; className?: string; full?: boolean }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useRunAction();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!/^[1-9]\d{5}$/.test(trimmed)) {
      setError("Please type the 6 numbers of your pincode");
      return;
    }
    setError(null);
    run(() => setDeliveryPincode(trimmed), {
      refresh: true,
      onSuccess: (result) => {
        setOpen(false);
        setValue("");
        if (result.serviceable) {
          toast.show(`Great! We deliver to ${trimmed} in about ${result.etaMinutes ?? 45} minutes.`, "success");
        } else {
          toast.show(`Sorry, we do not deliver to ${trimmed} yet.`, "error");
        }
      },
      onError: (message) => setError(message),
    });
  };

  const clear = () => run(() => clearDeliveryPincode(), { onSuccess: () => setOpen(false) });

  return (
    <div className={cn("relative", full && "w-full", className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn(
          "group flex h-11 items-center gap-2.5 rounded-2xl px-3 text-left transition active:scale-[0.98]",
          full ? "w-full bg-white ring-1 ring-stone-200 shadow-sm" : "bg-white ring-1 ring-stone-200 hover:ring-brand-300",
        )}
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
          <MapPin className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
            {pincode ? "Delivering to" : "Your area"}
          </span>
          <span className="block truncate text-sm font-bold text-ink tabular-nums">
            {pincode ?? "Tap to enter pincode"}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition group-hover:text-brand-600" aria-hidden />
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Enter your pincode">
          <button type="button" aria-label="Close" className="animate-fade-in absolute inset-0 bg-stone-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="animate-sheet-up relative w-full max-w-md rounded-t-[2rem] bg-white p-6 pb-8 shadow-lift sm:rounded-3xl">
            <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-stone-200 sm:hidden" aria-hidden />
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <MapPin className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <h2 className="text-xl font-black text-ink">Where should we deliver?</h2>
                  <p className="text-sm text-stone-500">Type your 6-digit pincode</p>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-stone-500 hover:bg-stone-100">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <UseLocationButton
              className="mb-1"
              onFound={(found) => {
                setOpen(false);
                setValue("");
                setError(null);
                if (found.serviceable) {
                  toast.show(`Great! We deliver to ${found.pincode} in about ${found.etaMinutes ?? 45} minutes.`, "success");
                } else {
                  toast.show(`Sorry, we do not deliver to ${found.pincode} yet.`, "error");
                }
              }}
            />
            <div className="my-5 flex items-center gap-3 text-xs font-bold tracking-wide text-stone-400 uppercase" aria-hidden>
              <span className="h-px flex-1 bg-stone-200" />
              or type it
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            <form onSubmit={submit} noValidate className="space-y-4">

              <label htmlFor="pincode-input" className="sr-only">Pincode</label>
              <input
                id="pincode-input"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                placeholder="560001"
                value={value}
                autoFocus
                onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))}
                aria-invalid={Boolean(error) || undefined}
                className="h-16 w-full rounded-2xl border-2 border-stone-200 bg-stone-50 text-center text-3xl font-black tracking-[0.3em] text-ink tabular-nums placeholder:text-stone-300 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 aria-[invalid=true]:border-red-400"
              />
              {error && (
                <p role="alert" className="flex items-center gap-2 text-sm font-semibold text-red-600">
                  <XCircle className="h-4 w-4" aria-hidden /> {error}
                </p>
              )}
              <Button type="submit" size="lg" block pending={pending} icon={<CheckCircle2 className="h-5 w-5" aria-hidden />}>
                Check my area
              </Button>
            </form>

            {pincode && (
              <button type="button" onClick={clear} disabled={pending} className="mt-5 w-full text-center text-sm font-semibold text-stone-500 hover:text-brand-600">
                Remove saved pincode
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
