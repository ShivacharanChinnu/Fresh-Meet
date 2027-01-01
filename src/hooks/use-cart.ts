"use client";

import { useSyncExternalStore } from "react";

// Cart lives in localStorage so guests can shop without an account. Prices are never stored here:
// the server recalculates everything when the cart is quoted or ordered.

export type CartItem = { productId: string; quantity: number };

const STORAGE_KEY = "taaza-cart-v1";
const MAX_LINES = 40;
const EMPTY: CartItem[] = [];

let snapshot: { raw: string | null; items: CartItem[] } = { raw: null, items: EMPTY };
const listeners = new Set<() => void>();

function parseItems(raw: string | null): CartItem[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    const items: CartItem[] = [];
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry === "object" &&
        typeof (entry as CartItem).productId === "string" &&
        Number.isInteger((entry as CartItem).quantity) &&
        (entry as CartItem).quantity > 0
      ) {
        items.push({ productId: (entry as CartItem).productId, quantity: (entry as CartItem).quantity });
      }
    }
    return items.slice(0, MAX_LINES);
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): CartItem[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== snapshot.raw) snapshot = { raw, items: parseItems(raw) };
  return snapshot.items;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function persist(items: CartItem[]) {
  const raw = JSON.stringify(items);
  window.localStorage.setItem(STORAGE_KEY, raw);
  snapshot = { raw, items };
  listeners.forEach((listener) => listener());
}

export function useCartItems(): CartItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setCartQuantity(productId: string, quantity: number) {
  const items = getSnapshot();
  const exists = items.some((item) => item.productId === productId);
  let next: CartItem[];
  if (quantity <= 0) {
    next = items.filter((item) => item.productId !== productId);
  } else if (exists) {
    next = items.map((item) => (item.productId === productId ? { productId, quantity } : item));
  } else {
    next = [...items, { productId, quantity }].slice(-MAX_LINES);
  }
  persist(next);
}

export function removeFromCart(productId: string) {
  setCartQuantity(productId, 0);
}

export function clearCart() {
  persist([]);
}
