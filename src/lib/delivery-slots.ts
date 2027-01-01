import { DELIVERY_DAYS_AHEAD, ETA_ROUNDING_MINUTES } from "./config";
import { addDays, atBusinessTime, businessDayStart, ceilToMinutes, formatDayLabel, formatWindow } from "./time";

// Pure delivery-time logic. Inputs are plain values so it can be unit tested without a database.

export type StoreHours = {
  opensAt: string;
  closesAt: string;
  prepMinutes: number;
  travelMinutes: number;
  slotMinutes: number;
  slotCapacity: number;
};

export type AsapOption = {
  available: boolean;
  closed: boolean;
  full: boolean;
  etaMinutes: number;
  estimatedAt: Date;
  windowStart: Date;
  windowEnd: Date;
};

export type DeliverySlot = {
  windowStart: Date;
  windowEnd: Date;
  dayLabel: string;
  label: string;
  booked: number;
  capacity: number;
  full: boolean;
};

const MINUTE_MS = 60_000;

export function etaMinutesFor(store: StoreHours, extraMinutes: number): number {
  return store.prepMinutes + store.travelMinutes + extraMinutes;
}

// The earliest moment an order placed now could be delivered. Kitchen work starts when the store opens.
function estimateDelivery(nowMs: number, store: StoreHours, extraMinutes: number) {
  const dayStart = businessDayStart(nowMs);
  const openMs = atBusinessTime(dayStart, store.opensAt);
  const closeMs = atBusinessTime(dayStart, store.closesAt);
  const base = Math.max(nowMs, openMs);
  const estimatedMs = ceilToMinutes(base + etaMinutesFor(store, extraMinutes) * MINUTE_MS, ETA_ROUNDING_MINUTES);
  return { estimatedMs, openMs, closeMs };
}

// Bookings are counted per delivery window. An ASAP order occupies the window that contains its estimate.
export function computeAsap(
  now: Date,
  store: StoreHours,
  extraMinutes: number,
  bookedByWindow: ReadonlyMap<number, number>,
): AsapOption {
  const nowMs = now.getTime();
  const { estimatedMs, openMs, closeMs } = estimateDelivery(nowMs, store, extraMinutes);
  const slotMs = store.slotMinutes * MINUTE_MS;
  const windowStartMs = openMs + Math.floor((estimatedMs - openMs) / slotMs) * slotMs;
  const booked = bookedByWindow.get(windowStartMs) ?? 0;
  const closed = nowMs >= closeMs || estimatedMs > closeMs;
  const full = booked >= store.slotCapacity;
  return {
    available: !closed && !full,
    closed,
    full,
    etaMinutes: etaMinutesFor(store, extraMinutes),
    estimatedAt: new Date(estimatedMs),
    windowStart: new Date(windowStartMs),
    windowEnd: new Date(windowStartMs + slotMs),
  };
}

// Scheduled delivery windows across the next few days. A window is offered only if it can still be
// reached after the earliest delivery time.
export function buildSlots(
  now: Date,
  store: StoreHours,
  extraMinutes: number,
  bookedByWindow: ReadonlyMap<number, number>,
  days: number = DELIVERY_DAYS_AHEAD,
): DeliverySlot[] {
  const nowMs = now.getTime();
  const { estimatedMs } = estimateDelivery(nowMs, store, extraMinutes);
  const slotMs = store.slotMinutes * MINUTE_MS;
  const today = businessDayStart(nowMs);
  const slots: DeliverySlot[] = [];

  for (let offset = 0; offset < days; offset++) {
    const dayStart = addDays(today, offset);
    const openMs = atBusinessTime(dayStart, store.opensAt);
    const closeMs = atBusinessTime(dayStart, store.closesAt);
    for (let start = openMs; start + slotMs <= closeMs; start += slotMs) {
      if (start + slotMs <= estimatedMs) continue;
      const booked = bookedByWindow.get(start) ?? 0;
      const windowStart = new Date(start);
      const windowEnd = new Date(start + slotMs);
      slots.push({
        windowStart,
        windowEnd,
        dayLabel: formatDayLabel(windowStart, now),
        label: formatWindow(windowStart, windowEnd),
        booked,
        capacity: store.slotCapacity,
        full: booked >= store.slotCapacity,
      });
    }
  }
  return slots;
}
