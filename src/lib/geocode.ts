import { isValidPincode } from "./pincode";

// OpenStreetMap's public Nominatim service allows one request per second per app, requires an identifying
// User-Agent, and asks for cached results. Only customer-triggered lookups reach it, so traffic stays low.
const ENDPOINT = "https://nominatim.openstreetmap.org/reverse";
const USER_AGENT = `TaazaMaans/1.0 (${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"})`;
const MIN_GAP_MS = 1100;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_LIMIT = 1000;

export type LocationFailure = "outside_india" | "no_pincode" | "busy" | "unavailable";
export type LocationLookup = { ok: true; pincode: string } | { ok: false; reason: LocationFailure };

export type NominatimResponse = {
  address?: { postcode?: string; country_code?: string };
};

type CacheEntry = { lookup: LocationLookup; expiresAt: number };

const cache = new Map<string, CacheEntry>();
let lastRequestAt = 0;

export function pincodeFromNominatim(data: NominatimResponse): LocationLookup {
  const address = data.address;
  if (!address || address.country_code !== "in") return { ok: false, reason: "outside_india" };
  const pincode = (address.postcode ?? "").replace(/\s/g, "");
  if (!isValidPincode(pincode)) return { ok: false, reason: "no_pincode" };
  return { ok: true, pincode };
}

// Rounding to three decimals groups requests within about 110 metres, so repeat taps hit the cache.
export async function reverseGeocodePincode(lat: number, lng: number): Promise<LocationLookup> {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.lookup;

  const now = Date.now();
  if (now - lastRequestAt < MIN_GAP_MS) return { ok: false, reason: "busy" };
  lastRequestAt = now;

  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(lat),
    lon: String(lng),
    zoom: "18",
    addressdetails: "1",
  });

  let data: NominatimResponse;
  try {
    const response = await fetch(`${ENDPOINT}?${params}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "en" },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    if (!response.ok) return { ok: false, reason: "unavailable" };
    data = (await response.json()) as NominatimResponse;
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  const lookup = pincodeFromNominatim(data);
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, { lookup, expiresAt: Date.now() + CACHE_TTL_MS });
  return lookup;
}
