"use client";

import { useEffect, useState } from "react";
import { getQuote } from "@/actions/checkout";
import type { CartItem } from "@/hooks/use-cart";
import type { QuoteView } from "@/lib/checkout";

export type QuoteState = {
  status: "loading" | "ready" | "error";
  view: QuoteView | null;
  message: string | null;
};

const INITIAL: QuoteState = { status: "loading", view: null, message: null };

// Asks the server to price the cart. Answers that arrive late are dropped, so the screen never shows old totals.
export function useQuote(items: CartItem[], addressId: string | null, couponCode: string | null): QuoteState {
  const key = JSON.stringify({ items, addressId, couponCode });
  const [state, setState] = useState<QuoteState>(INITIAL);

  useEffect(() => {
    const payload = JSON.parse(key) as { items: CartItem[]; addressId: string | null; couponCode: string | null };
    if (payload.items.length === 0) return;

    let active = true;
    const timer = window.setTimeout(async () => {
      setState((previous) => ({ ...previous, status: "loading" }));
      const result = await getQuote({
        items: payload.items,
        addressId: payload.addressId ?? undefined,
        couponCode: payload.couponCode ?? undefined,
      });
      if (!active) return;
      setState((previous) =>
        result.ok
          ? { status: "ready", view: result.data, message: null }
          : { status: "error", view: previous.view, message: result.error },
      );
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key]);

  return state;
}
