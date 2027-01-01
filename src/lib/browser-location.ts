export type LocationProblem = "unsupported" | "denied" | "unavailable";
export type BrowserPosition = { ok: true; lat: number; lng: number } | { ok: false; problem: LocationProblem };

export const LOCATION_PROBLEM_MESSAGES: Record<LocationProblem, string> = {
  unsupported: "This phone cannot share its location. Please type the details instead.",
  denied: "Location is turned off. Allow it in your phone settings, or type the details instead.",
  unavailable: "We could not find your location. Please type the details instead.",
};

// Asks the device for its position once. Never throws, so callers can show a plain message.
export function readCurrentPosition(): Promise<BrowserPosition> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve({ ok: false, problem: "unsupported" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ ok: true, lat: coords.latitude, lng: coords.longitude }),
      (error) => resolve({ ok: false, problem: error.code === error.PERMISSION_DENIED ? "denied" : "unavailable" }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  });
}
