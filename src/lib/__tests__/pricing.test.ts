import { describe, expect, it } from "vitest";
import { computeTotals, evaluateCoupon, type CouponRule } from "../pricing";

const baseCoupon: CouponRule = {
  code: "TEST",
  kind: "PERCENT",
  value: 10,
  maxDiscountPaise: 10000,
  minOrderPaise: 40000,
  startsAt: null,
  expiresAt: null,
  usageLimit: null,
  usedCount: 0,
  isActive: true,
};

const now = new Date("2027-01-01T10:00:00+05:30");

describe("evaluateCoupon", () => {
  it("applies a percentage discount", () => {
    const result = evaluateCoupon(baseCoupon, 60000, now);
    expect(result).toEqual({ ok: true, discountPaise: 6000 });
  });

  it("caps percentage discounts at the maximum", () => {
    const result = evaluateCoupon(baseCoupon, 200000, now);
    expect(result).toEqual({ ok: true, discountPaise: 10000 });
  });

  it("applies flat discounts but never more than the subtotal", () => {
    const flat = { ...baseCoupon, kind: "FLAT" as const, value: 5000, minOrderPaise: 0 };
    expect(evaluateCoupon(flat, 60000, now)).toEqual({ ok: true, discountPaise: 5000 });
    expect(evaluateCoupon({ ...flat, value: 90000 }, 60000, now)).toEqual({ ok: true, discountPaise: 60000 });
  });

  it("rejects coupons below the minimum order", () => {
    expect(evaluateCoupon(baseCoupon, 30000, now).ok).toBe(false);
  });

  it("rejects inactive, expired, not-yet-started and exhausted coupons", () => {
    expect(evaluateCoupon({ ...baseCoupon, isActive: false }, 60000, now).ok).toBe(false);
    expect(evaluateCoupon({ ...baseCoupon, expiresAt: new Date("2026-12-31T23:59:59+05:30") }, 60000, now).ok).toBe(false);
    expect(evaluateCoupon({ ...baseCoupon, startsAt: new Date("2027-01-02T00:00:00+05:30") }, 60000, now).ok).toBe(false);
    expect(evaluateCoupon({ ...baseCoupon, usageLimit: 5, usedCount: 5 }, 60000, now).ok).toBe(false);
  });
});

describe("computeTotals", () => {
  const rules = { deliveryFeePaise: 3000, freeDeliveryAbovePaise: 60000, minOrderPaise: 30000 };

  it("charges the delivery fee below the free-delivery threshold", () => {
    const totals = computeTotals({ subtotalPaise: 50000, discountPaise: 0, ...rules });
    expect(totals.deliveryFeePaise).toBe(3000);
    expect(totals.totalPaise).toBe(53000);
    expect(totals.freeDeliveryRemainingPaise).toBe(10000);
  });

  it("waives the delivery fee at or above the threshold", () => {
    const totals = computeTotals({ subtotalPaise: 60000, discountPaise: 0, ...rules });
    expect(totals.isFreeDelivery).toBe(true);
    expect(totals.deliveryFeePaise).toBe(0);
  });

  it("subtracts the discount from the subtotal before adding delivery", () => {
    const totals = computeTotals({ subtotalPaise: 50000, discountPaise: 5000, ...rules });
    expect(totals.totalPaise).toBe(50000 - 5000 + 3000);
  });

  it("flags orders below the minimum and reports the shortfall", () => {
    const totals = computeTotals({ subtotalPaise: 20000, discountPaise: 0, ...rules });
    expect(totals.belowMinOrder).toBe(true);
    expect(totals.minOrderShortfallPaise).toBe(10000);
  });

  it("does not charge delivery on an empty cart", () => {
    const totals = computeTotals({ subtotalPaise: 0, discountPaise: 0, ...rules });
    expect(totals.deliveryFeePaise).toBe(0);
    expect(totals.belowMinOrder).toBe(false);
  });
});
