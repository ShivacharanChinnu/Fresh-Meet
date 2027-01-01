import { clsx, type ClassValue } from "clsx";
import { BRAND } from "./config";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

// Human-friendly order reference. No 0/O/1/I to avoid confusion when read out over the phone.
// Web Crypto keeps this module usable from client components too. 32 divides 2^32, so the pick is unbiased.
const ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomIndex(max: number): number {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0] % max;
}

export function generateOrderNumber(): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += ORDER_ALPHABET[randomIndex(ORDER_ALPHABET.length)];
  return `${BRAND.orderPrefix}-${code}`;
}

// Only same-site relative paths are allowed after login, which prevents open redirects.
export function safeNextPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

export function initials(name: string | null | undefined, fallback = "M"): string {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || fallback;
}

export function maskPhone(phone: string): string {
  return phone.length > 4 ? `${phone.slice(0, 3)} •••• ${phone.slice(-3)}` : phone;
}
