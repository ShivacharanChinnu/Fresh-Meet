"use client";

import { Minus, Plus } from "lucide-react";
import { formatQuantity, type Unit } from "@/lib/units";

// Big, clear − and + buttons. The number in the middle is always readable at a glance.
export function QuantityStepper({
  value,
  min,
  step,
  max,
  unit,
  onChange,
  allowZero = false,
  disabled,
  size = "md",
  label,
}: {
  value: number;
  min: number;
  step: number;
  max: number;
  unit: Unit;
  onChange: (next: number) => void;
  allowZero?: boolean;
  disabled?: boolean;
  size?: "xs" | "sm" | "md";
  label: string;
}) {
  const decrementTarget = value <= min ? 0 : Math.max(min, value - step);
  const incrementTarget = value === 0 ? min : Math.min(max, value + step);
  const decrementDisabled = disabled || (!allowZero && value <= min) || value === 0;
  const incrementDisabled = disabled || value >= max;
  const buttonSize = size === "xs" ? "h-8 w-8" : size === "sm" ? "h-10 w-10" : "h-12 w-12";
  const textSize = size === "xs" ? "min-w-[2.5rem] text-sm" : size === "sm" ? "min-w-[4.5rem] text-sm" : "min-w-[6rem] text-lg";
  const iconSize = size === "md" ? "h-5 w-5" : "h-4 w-4";

  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex items-center rounded-2xl bg-stone-100 p-1 ring-1 ring-inset ring-stone-200 ${disabled ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        aria-label={`Less ${label}`}
        disabled={decrementDisabled}
        onClick={() => onChange(decrementTarget)}
        className={`grid ${buttonSize} place-items-center rounded-xl bg-white text-ink shadow-sm transition hover:text-brand-600 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <Minus className={iconSize} strokeWidth={3} aria-hidden />
      </button>
      <span aria-live="polite" className={`${textSize} px-2 text-center font-black text-ink tabular-nums`}>
        {value > 0 ? formatQuantity(value, unit) : "—"}
      </span>
      <button
        type="button"
        aria-label={`More ${label}`}
        disabled={incrementDisabled}
        onClick={() => onChange(incrementTarget)}
        className={`grid ${buttonSize} place-items-center rounded-xl bg-brand-600 text-white shadow-glow transition hover:bg-brand-700 active:scale-90 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none`}
      >
        <Plus className={iconSize} strokeWidth={3} aria-hidden />
      </button>
    </div>
  );
}
