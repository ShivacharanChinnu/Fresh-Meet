"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCartItems } from "@/hooks/use-cart";
import { useIsClient } from "@/hooks/use-mounted";

export function CartLink({ className }: { className?: string }) {
  const items = useCartItems();
  const isClient = useIsClient();
  const count = isClient ? items.length : 0;

  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
      className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-ink ring-1 ring-stone-200 shadow-sm transition active:scale-95 hover:ring-brand-300 ${className ?? ""}`}
    >
      <ShoppingBag className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span className="animate-pop absolute -top-1.5 -right-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-brand-600 px-1.5 text-xs font-black text-white ring-2 ring-white tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}
