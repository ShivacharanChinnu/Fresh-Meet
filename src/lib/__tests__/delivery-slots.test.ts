import { describe, expect, it } from "vitest";
import { buildSlots, computeAsap, type StoreHours } from "../delivery-slots";

const store: StoreHours = {
  opensAt: "08:00",
  closesAt: "21:00",
  prepMinutes: 20,
  travelMinutes: 25,
  slotMinutes: 30,
  slotCapacity: 10,
};

// 2027-01-01 in India (UTC+5:30)
const ist = (hhmm: string, day = 1) => new Date(`2027-01-${String(day).padStart(2, "0")}T${hhmm}:00+05:30`);
const noBookings = new Map<number, number>();

describe("computeAsap", () => {
  it("estimates arrival as prep + travel from now, rounded up to 5 minutes", () => {
    const result = computeAsap(ist("10:00"), store, 0, noBookings);
    expect(result.available).toBe(true);
    expect(result.etaMinutes).toBe(45);
    expect(result.estimatedAt.getTime()).toBe(ist("10:45").getTime());
  });

  it("adds the pincode's extra minutes to the estimate", () => {
    const result = computeAsap(ist("10:00"), store, 10, noBookings);
    expect(result.estimatedAt.getTime()).toBe(ist("10:55").getTime());
  });

  it("uses the opening time as the base when ordering before the store opens", () => {
    const result = computeAsap(ist("06:00"), store, 0, noBookings);
    expect(result.estimatedAt.getTime()).toBe(ist("08:45").getTime());
  });

  it("is unavailable once the store has closed for the day", () => {
    const result = computeAsap(ist("21:30"), store, 0, noBookings);
    expect(result.available).toBe(false);
    expect(result.closed).toBe(true);
  });

  it("is unavailable when the estimate would land after closing", () => {
    const result = computeAsap(ist("20:40"), store, 0, noBookings);
    expect(result.closed).toBe(true);
    expect(result.available).toBe(false);
  });

  it("is unavailable when the ASAP delivery window is full", () => {
    const window = ist("10:30").getTime();
    const result = computeAsap(ist("10:00"), store, 0, new Map([[window, 10]]));
    expect(result.full).toBe(true);
    expect(result.available).toBe(false);
  });
});

describe("buildSlots", () => {
  it("only offers windows that can still be reached after the earliest delivery time", () => {
    const slots = buildSlots(ist("10:00"), store, 0, noBookings, 1);
    // Earliest is 10:45, so the 10:30-11:00 window is still reachable and is the first offered.
    expect(slots[0].windowStart.getTime()).toBe(ist("10:30").getTime());
    expect(slots.at(-1)?.windowStart.getTime()).toBe(ist("20:30").getTime());
  });

  it("covers the requested number of days, skipping windows before the cutoff", () => {
    const slots = buildSlots(ist("10:00"), store, 0, noBookings, 3);
    // Today: 10:30 to 20:30 (21 windows). Each following day: 08:00 to 20:30 (26 windows).
    expect(slots).toHaveLength(21 + 26 + 26);
  });

  it("marks windows as full when their capacity is used", () => {
    const window = ist("12:00").getTime();
    const slots = buildSlots(ist("10:00"), store, 0, new Map([[window, 10]]), 1);
    const match = slots.find((slot) => slot.windowStart.getTime() === window);
    expect(match?.full).toBe(true);
  });

  it("labels windows in Indian time with a day label", () => {
    const slots = buildSlots(ist("10:00"), store, 0, noBookings, 2);
    expect(slots[0].dayLabel).toBe("Today");
    expect(slots.find((slot) => slot.windowStart.getTime() === ist("08:00", 2).getTime())?.dayLabel).toBe("Tomorrow");
  });
});
