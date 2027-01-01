"use client";

import { Plus, ShoppingBag } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { setCartQuantity, useCartItems } from "@/hooks/use-cart";
import { useIsClient } from "@/hooks/use-mounted";
import type { Unit } from "@/lib/units";
import { QuantityStepper } from "./quantity-stepper";

// "Add" for a new item, then a friendly − qty + once it is in the cart.
export function AddToCartButton({
  productId,
  name,
  min,
  step,
  max,
  unit,
  disabled,
  size = "md",
  showToast = true,
  className,
}: {
  productId: string;
  name: string;
  min: number;
  step: number;
  max: number;
  unit: Unit;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  showToast?: boolean;
  className?: string;
}) {
  const items = useCartItems();
  const isClient = useIsClient();
  const toast = useToast();
  const current = isClient ? (items.find((item) => item.productId === productId)?.quantity ?? 0) : 0;

  if (current === 0) {
    const tall = size === "lg";
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={`Add ${name} to cart`}
        onClick={() => {
          setCartQuantity(productId, min);
          if (showToast) toast.show(`Added to your cart: ${name}`, "success");
        }}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-b from-brand-500 to-brand-700 font-black text-white shadow-glow transition duration-200 active:scale-95 hover:from-brand-600 hover:to-brand-800 disabled:cursor-not-allowed disabled:from-stone-300 disabled:to-stone-300 disabled:shadow-none ${
          tall ? "h-14 px-6 text-lg" : size === "sm" ? "h-11 px-3.5 text-sm" : "h-12 px-5 text-base"
        } ${className ?? ""}`}
      >
        <Plus className={tall ? "h-5 w-5" : "h-4 w-4"} strokeWidth={3} aria-hidden />
        Add
      </button>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <QuantityStepper
        value={current}
        min={min}
        step={step}
        max={max}
        unit={unit}
        size={size === "lg" ? "md" : size === "sm" ? "xs" : "sm"}
        label={name}
        allowZero
        disabled={disabled}
        onChange={(next) => setCartQuantity(productId, next)}
      />
      {size === "lg" && <ShoppingBag className="h-5 w-5 text-emerald-600" aria-hidden />}
    </div>
  );
}
