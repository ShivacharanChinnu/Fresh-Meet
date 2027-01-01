// Pure pricing rules. The server is the only source of truth for prices and totals.

export type CouponRule = {
  code: string;
  kind: "PERCENT" | "FLAT";
  value: number;
  maxDiscountPaise: number | null;
  minOrderPaise: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export type CouponEvaluation = { ok: true; discountPaise: number } | { ok: false; message: string };

export function evaluateCoupon(rule: CouponRule, subtotalPaise: number, now: Date): CouponEvaluation {
  if (!rule.isActive) return { ok: false, message: "This coupon is no longer active." };
  if (rule.startsAt && now < rule.startsAt) return { ok: false, message: "This coupon is not active yet." };
  if (rule.expiresAt && now > rule.expiresAt) return { ok: false, message: "This coupon has expired." };
  if (rule.usageLimit !== null && rule.usedCount >= rule.usageLimit) {
    return { ok: false, message: "This coupon has been fully redeemed." };
  }
  if (subtotalPaise < rule.minOrderPaise) {
    return { ok: false, message: "Add more items to use this coupon." };
  }

  let discount =
    rule.kind === "PERCENT" ? Math.floor((subtotalPaise * rule.value) / 100) : rule.value;
  if (rule.kind === "PERCENT" && rule.maxDiscountPaise !== null) {
    discount = Math.min(discount, rule.maxDiscountPaise);
  }
  discount = Math.min(discount, subtotalPaise);
  if (discount <= 0) return { ok: false, message: "This coupon does not apply to your cart." };
  return { ok: true, discountPaise: discount };
}

export type TotalsInput = {
  subtotalPaise: number;
  deliveryFeePaise: number;
  freeDeliveryAbovePaise: number;
  minOrderPaise: number;
  discountPaise: number;
};

export type Totals = {
  subtotalPaise: number;
  discountPaise: number;
  deliveryFeePaise: number;
  totalPaise: number;
  isFreeDelivery: boolean;
  freeDeliveryRemainingPaise: number;
  belowMinOrder: boolean;
  minOrderShortfallPaise: number;
};

export function computeTotals(input: TotalsInput): Totals {
  const { subtotalPaise, freeDeliveryAbovePaise, minOrderPaise } = input;
  const hasFreeDelivery = freeDeliveryAbovePaise > 0;
  const isFreeDelivery = subtotalPaise > 0 && hasFreeDelivery && subtotalPaise >= freeDeliveryAbovePaise;
  const deliveryFeePaise = subtotalPaise === 0 || isFreeDelivery ? 0 : input.deliveryFeePaise;
  const discountPaise = Math.min(Math.max(input.discountPaise, 0), subtotalPaise);
  const freeDeliveryRemainingPaise = hasFreeDelivery && !isFreeDelivery ? freeDeliveryAbovePaise - subtotalPaise : 0;
  const minOrderShortfallPaise = Math.max(0, minOrderPaise - subtotalPaise);
  return {
    subtotalPaise,
    discountPaise,
    deliveryFeePaise,
    totalPaise: subtotalPaise - discountPaise + deliveryFeePaise,
    isFreeDelivery,
    freeDeliveryRemainingPaise,
    belowMinOrder: subtotalPaise > 0 && minOrderShortfallPaise > 0,
    minOrderShortfallPaise,
  };
}
