import { describe, expect, it } from "vitest";
import { canTransition, CUSTOMER_CANCELLABLE, progressIndex } from "../order-status";
import { formatQuantity, lineTotalPaise, toBaseQuantity, fromBaseQuantity } from "../units";
import { normalizePhone, placeOrderInput } from "../validation";
import { businessDayStart, formatTime } from "../time";
import { safeNextPath, slugify, generateOrderNumber } from "../utils";

describe("order status transitions", () => {
  it("allows the forward path and cancellation before dispatch", () => {
    expect(canTransition("PLACED", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "PREPARING")).toBe(true);
    expect(canTransition("PREPARING", "OUT_FOR_DELIVERY")).toBe(true);
    expect(canTransition("OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);
    expect(canTransition("PLACED", "CANCELLED")).toBe(true);
  });

  it("blocks skipping steps and leaving terminal states", () => {
    expect(canTransition("PLACED", "DELIVERED")).toBe(false);
    expect(canTransition("OUT_FOR_DELIVERY", "CANCELLED")).toBe(false);
    expect(canTransition("DELIVERED", "PLACED")).toBe(false);
    expect(canTransition("CANCELLED", "PLACED")).toBe(false);
  });

  it("only lets customers cancel early orders", () => {
    expect(CUSTOMER_CANCELLABLE).toEqual(["PLACED", "CONFIRMED"]);
  });

  it("maps statuses to progress steps", () => {
    expect(progressIndex("PLACED")).toBe(0);
    expect(progressIndex("DELIVERED")).toBe(4);
    expect(progressIndex("CANCELLED")).toBe(-1);
  });
});

describe("units and quantities", () => {
  it("prices weighed cuts per kilogram", () => {
    expect(lineTotalPaise(90000, 250, "KG")).toBe(22500);
    expect(lineTotalPaise(90000, 1500, "KG")).toBe(135000);
  });

  it("prices counted items per piece", () => {
    expect(lineTotalPaise(55000, 2, "PIECE")).toBe(110000);
  });

  it("formats grams and kilograms", () => {
    expect(formatQuantity(250, "KG")).toBe("250 g");
    expect(formatQuantity(1500, "KG")).toBe("1.5 kg");
    expect(formatQuantity(1, "PIECE")).toBe("1 piece");
    expect(formatQuantity(3, "PIECE")).toBe("3 pieces");
  });

  it("converts admin kilograms to stored grams and back", () => {
    expect(toBaseQuantity("KG", 2.5)).toBe(2500);
    expect(fromBaseQuantity("KG", 2500)).toBe(2.5);
    expect(toBaseQuantity("PIECE", 6)).toBe(6);
  });
});

describe("phone numbers", () => {
  it("accepts common Indian formats and normalises to +91", () => {
    expect(normalizePhone("9876543210")).toBe("+919876543210");
    expect(normalizePhone("+91 98765 43210")).toBe("+919876543210");
    expect(normalizePhone("09876543210")).toBe("+919876543210");
    expect(normalizePhone("919876543210")).toBe("+919876543210");
  });

  it("rejects numbers that are not Indian mobiles", () => {
    expect(normalizePhone("1234567890")).toBeNull();
    expect(normalizePhone("98765")).toBeNull();
    expect(normalizePhone("abcdefghij")).toBeNull();
  });
});

describe("order input validation", () => {
  const base = {
    items: [{ productId: "p1", quantity: 500 }],
    addressId: "addr1",
    paymentMethod: "COD",
    idempotencyKey: "key-12345678",
  };

  it("requires a window for scheduled delivery", () => {
    expect(placeOrderInput.safeParse({ ...base, deliveryType: "SCHEDULED" }).success).toBe(false);
    expect(
      placeOrderInput.safeParse({ ...base, deliveryType: "SCHEDULED", windowStart: "2027-01-01T12:00:00.000Z" }).success,
    ).toBe(true);
  });

  it("does not require a window for express delivery", () => {
    expect(placeOrderInput.safeParse({ ...base, deliveryType: "ASAP" }).success).toBe(true);
  });

  it("rejects empty carts and absurd quantities", () => {
    expect(placeOrderInput.safeParse({ ...base, items: [], deliveryType: "ASAP" }).success).toBe(false);
    expect(
      placeOrderInput.safeParse({ ...base, items: [{ productId: "p1", quantity: 0 }], deliveryType: "ASAP" }).success,
    ).toBe(false);
  });
});

describe("helpers", () => {
  it("only allows same-site relative redirects", () => {
    expect(safeNextPath("/orders/abc")).toBe("/orders/abc");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath(undefined, "/account")).toBe("/account");
  });

  it("creates URL-safe slugs", () => {
    expect(slugify("Goat Head (Cleaned)!")).toBe("goat-head-cleaned");
    expect(slugify("  Chicken   Curry  ")).toBe("chicken-curry");
  });

  it("generates order numbers without ambiguous characters", () => {
    const number = generateOrderNumber();
    expect(number).toMatch(/^TM-[A-HJ-NP-Z2-9]{6}$/);
  });

  it("works out the start of the business day in IST", () => {
    // 20:00 UTC on 1 Jan is 01:30 IST on 2 Jan.
    const start = businessDayStart(Date.parse("2027-01-01T20:00:00Z"));
    expect(new Date(start).toISOString()).toBe("2027-01-01T18:30:00.000Z");
  });

  it("formats times in Indian Standard Time regardless of server zone", () => {
    expect(formatTime(new Date("2027-01-01T13:00:00Z"))).toBe("6:30 PM");
  });
});
