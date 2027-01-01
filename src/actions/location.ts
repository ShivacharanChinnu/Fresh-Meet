"use server";

import { fail, ok, type ActionResult } from "@/lib/action-result";
import { rateLimit } from "@/lib/auth/rate-limit";
import { reverseGeocodeAddress, type DeliveryAddressHint, type LocationFailure } from "@/lib/geocode";
import { getClientIp } from "@/lib/request";
import { locationInput } from "@/lib/validation";

const FAILURE_MESSAGES: Record<LocationFailure, string> = {
  outside_india: "Your location is outside India. Please type the address.",
  no_pincode: "We found your place but not its pincode. Please type the address.",
  busy: "Please wait a moment and try again.",
  unavailable: "We could not find your location right now. Please type the address.",
};

// Fills the checkout form from the phone's position. The customer still checks and completes the address.
export async function lookupAddressFromLocation(input: { lat: number; lng: number }): Promise<ActionResult<DeliveryAddressHint>> {
  const limit = rateLimit(`geo-lookup:ip:${await getClientIp()}`, 30, 60 * 60_000);
  if (!limit.allowed) return fail("Too many location lookups. Please type the address instead.");

  const parsed = locationInput.safeParse(input);
  if (!parsed.success) return fail("We could not read your location. Please type the address.");

  const lookup = await reverseGeocodeAddress(parsed.data.lat, parsed.data.lng);
  if (!lookup.ok) return fail(FAILURE_MESSAGES[lookup.reason]);
  return ok(lookup.address);
}
