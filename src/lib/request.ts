import { cookies, headers } from "next/headers";
import { isValidPincode } from "./pincode";

export const PINCODE_COOKIE = "taaza_pincode";

export async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  return requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown";
}

export async function getDeliveryPincode(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(PINCODE_COOKIE)?.value;
  return value && isValidPincode(value) ? value : null;
}
