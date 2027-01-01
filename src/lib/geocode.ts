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

export type DeliveryAddressHint = {
  pincode: string;
  line1: string;
  locality: string;
  city: string;
  landmark: string;
};
export type AddressLookup = { ok: true; address: DeliveryAddressHint } | { ok: false; reason: LocationFailure };

export type NominatimResponse = {
  address?: Record<string, string | undefined>;
};

type CacheEntry = { data: NominatimResponse; expiresAt: number };

const cache = new Map<string, CacheEntry>();
let lastRequestAt = 0;

export function pincodeFromNominatim(data: NominatimResponse): LocationLookup {
  const address = data.address;
  if (!address || address.country_code !== "in") return { ok: false, reason: "outside_india" };
  const pincode = (address.postcode ?? "").replace(/\s/g, "");
  if (!isValidPincode(pincode)) return { ok: false, reason: "no_pincode" };
  return { ok: true, pincode };
}

function tidy(value: string | undefined, max: number): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

// Maps OpenStreetMap's address parts onto the checkout form. Any field the map does not know stays empty.
// The house or flat is never guessed, so line 1 only holds a house number the map itself provides.
export function addressFromNominatim(data: NominatimResponse): AddressLookup {
  const pin = pincodeFromNominatim(data);
  if (!pin.ok) return pin;
  const a = data.address ?? {};
  const road = a.road ?? a.pedestrian ?? a.footway ?? a.path;
  const area = a.suburb ?? a.neighbourhood ?? a.quarter ?? a.village ?? a.hamlet;
  return {
    ok: true,
    address: {
      pincode: pin.pincode,
      line1: tidy(a.house_number, 140),
      locality: tidy([road, area].filter(Boolean).join(", "), 80),
      city: tidy(a.city ?? a.town ?? a.municipality ?? a.county ?? a.state_district, 60),
      landmark: tidy(a.amenity ?? a.building ?? a.shop ?? a.tourism ?? a.leisure ?? a.office, 120),
    },
  };
}

type Fetched = { ok: true; data: NominatimResponse } | { ok: false; reason: LocationFailure };

// Rounding to three decimals groups requests within about 110 metres, so repeat taps hit the cache.
async function fetchNominatim(lat: number, lng: number): Promise<Fetched> {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return { ok: true, data: cached.data };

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

  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return { ok: true, data };
}

export async function reverseGeocodePincode(lat: number, lng: number): Promise<LocationLookup> {
  const fetched = await fetchNominatim(lat, lng);
  if (!fetched.ok) return fetched;
  return pincodeFromNominatim(fetched.data);
}

export async function reverseGeocodeAddress(lat: number, lng: number): Promise<AddressLookup> {
  const fetched = await fetchNominatim(lat, lng);
  if (!fetched.ok) return fetched;
  return addressFromNominatim(fetched.data);
}
