"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { setCartQuantity, useCartItems } from "@/hooks/use-cart";
import { useIsClient } from "@/hooks/use-mounted";
import { formatPaise } from "@/lib/money";
import { formatQuantity, isScaledUnit, lineTotalPaise, type Unit } from "@/lib/units";
import { QuantityStepper } from "./quantity-stepper";

// Quantity stepper plus a sticky "Add to cart" bar on phones, so the button is always in thumb reach.
export function ProductPurchase({
  productId,
  name,
  unit,
  pricePaise,
  min,
  step,
  max,
  disabled,
}: {
  productId: string;
  name: string;
  unit: Unit;
  pricePaise: number;
  min: number;
  step: number;
  max: number;
  disabled?: boolean;
}) {
  const items = useCartItems();
  const isClient = useIsClient();
  const toast = useToast();
  const inCart = isClient ? (items.find((item) => item.productId === productId)?.quantity ?? 0) : 0;

  // Start at about 1 kg for weighed cuts, or the minimum for piece-priced items.
  const [quantity, setQuantity] = useState(() => {
    if (!isScaledUnit(unit)) return min;
    const target = Math.min(max, 1000);
    return target <= min ? min : min + Math.floor((target - min) / step) * step;
  });

  const total = lineTotalPaise(pricePaise, quantity, unit);
  const add = () => {
    setCartQuantity(productId, Math.min(max, inCart + quantity));
    toast.show(`Added ${formatQuantity(quantity, unit)} of ${name}`, "success");
  };

  return (
    <>
      <div className="mt-6">
        <p className="mb-2 text-sm font-black tracking-wide text-stone-500 uppercase">How much do you need?</p>
        <div className="flex items-center justify-between gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-stone-200/70">
          <QuantityStepper
            value={quantity}
            min={min}
            step={step}
            max={max}
            unit={unit}
            label={`quantity of ${name}`}
            disabled={disabled}
            onChange={setQuantity}
          />
          <div className="text-right">
            <p className="text-xs font-bold text-stone-500">You pay</p>
            <p className="text-2xl font-black text-ink tabular-nums">{formatPaise(total)}</p>
          </div>
        </div>
        {inCart > 0 && (
          <p className="mt-3 flex items-center justify-between text-sm text-stone-600">
            <span>{formatQuantity(inCart, unit)} already in your cart</span>
            <Link href="/cart" className="font-black text-brand-700">
              View cart
            </Link>
          </p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 border-t border-stone-200 bg-white/95 p-3 shadow-lift backdrop-blur md:static md:z-auto md:mt-6 md:border-0 md:bg-transparent md:p-0 md:shadow-none">
        <div className="mx-auto flex max-w-lg items-center gap-3 md:max-w-none">
          <div className="min-w-0 flex-1 md:hidden">
            <p className="text-xs font-bold text-stone-500">{formatQuantity(quantity, unit)}</p>
            <p className="text-xl font-black text-ink tabular-nums">{formatPaise(total)}</p>
          </div>
          <Button size="lg" disabled={disabled} onClick={add} className="flex-1 md:w-full" icon={<ShoppingBag className="h-5 w-5" aria-hidden />}>
            Add to cart
          </Button>
        </div>
      </div>
    </>
  );
}
