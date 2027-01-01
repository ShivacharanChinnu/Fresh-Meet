import { Prisma, type ServiceArea, type Store } from "@prisma/client";
import { db } from "./db";
import { DELIVERY_DAYS_AHEAD } from "./config";
import { getSettings } from "./settings";
import { buildSlots, computeAsap, etaMinutesFor, type AsapOption, type DeliverySlot, type StoreHours } from "./delivery-slots";
import { addDays, businessDayStart, formatTime, formatWindow } from "./time";
import { computeTotals, evaluateCoupon, type CouponRule } from "./pricing";
import { formatQuantity, isUnit, lineTotalPaise, type Unit } from "./units";
import { formatPaise } from "./money";
import { isValidPincode } from "./pincode";
import { generateOrderNumber } from "./utils";
import type { PlaceOrderInput } from "./validation";

// Cart evaluation and order placement. Everything that decides price, stock, delivery time or
// capacity runs here on the server, inside a database transaction where it matters.

type Tx = Prisma.TransactionClient;

export class CheckoutError extends Error {}

export type CartRequestLine = { productId: string; quantity: number };

export type LineStatus = "OK" | "INVALID" | "REMOVED" | "UNAVAILABLE";

export type QuoteLine = {
  productId: string;
  name: string;
  unit: Unit;
  imageUrl: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  minQty: number;
  stepQty: number;
  maxQty: number;
  status: LineStatus;
  message: string | null;
};

export type DeliveryView = {
  asap: {
    available: boolean;
    closed: boolean;
    full: boolean;
    etaMinutes: number;
    estimatedAt: string;
    windowStart: string;
    windowEnd: string;
  };
  slots: Array<{
    windowStart: string;
    windowEnd: string;
    dayLabel: string;
    label: string;
    full: boolean;
    remaining: number;
  }>;
};

export type QuoteView = {
  lines: QuoteLine[];
  pincode: string | null;
  store: { id: string; name: string; etaMinutes: number } | null;
  problems: string[];
  subtotalPaise: number;
  discountPaise: number;
  deliveryFeePaise: number;
  deliveryFeeKnown: boolean;
  totalPaise: number;
  isFreeDelivery: boolean;
  freeDeliveryRemainingPaise: number;
  freeDeliveryAbovePaise: number;
  minOrderPaise: number;
  belowMinOrder: boolean;
  minOrderShortfallPaise: number;
  coupon: { code: string; applied: boolean; message: string } | null;
  delivery: DeliveryView | null;
  orderingEnabled: boolean;
  canCheckout: boolean;
};

type OkLine = QuoteLine & { status: "OK" };

export type CartEvaluation = {
  view: QuoteView;
  okLines: OkLine[];
  store: Store | null;
  storeProducts: Map<string, { isAvailable: boolean; stockQty: number | null }>;
  couponRow: { id: string; code: string; usedCount: number } | null;
  asap: AsapOption | null;
  slots: DeliverySlot[];
};

function mergeLines(items: CartRequestLine[]): CartRequestLine[] {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

function quantityProblem(
  product: { minQty: number; stepQty: number; maxQty: number },
  unit: Unit,
  quantity: number,
): string | null {
  if (quantity < product.minQty) return `Minimum is ${formatQuantity(product.minQty, unit)}`;
  if (quantity > product.maxQty) return `Maximum is ${formatQuantity(product.maxQty, unit)}`;
  if ((quantity - product.minQty) % product.stepQty !== 0) {
    return `Quantities go up in steps of ${formatQuantity(product.stepQty, unit)}`;
  }
  return null;
}

function toCouponRule(row: {
  code: string;
  kind: string;
  value: number;
  maxDiscountPaise: number | null;
  minOrderPaise: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}): CouponRule {
  return {
    code: row.code,
    kind: row.kind === "PERCENT" ? "PERCENT" : "FLAT",
    value: row.value,
    maxDiscountPaise: row.maxDiscountPaise,
    minOrderPaise: row.minOrderPaise,
    startsAt: row.startsAt,
    expiresAt: row.expiresAt,
    usageLimit: row.usageLimit,
    usedCount: row.usedCount,
    isActive: row.isActive,
  };
}

export async function evaluateCart(
  tx: Tx,
  params: { lines: CartRequestLine[]; pincode: string | null; couponCode?: string; now: Date },
): Promise<CartEvaluation> {
  const { now } = params;
  const settings = await getSettings();
  const requested = mergeLines(params.lines);
  const problems: string[] = [];

  const products = requested.length
    ? await tx.product.findMany({
        where: { id: { in: requested.map((line) => line.productId) } },
        select: {
          id: true,
          name: true,
          unit: true,
          pricePaise: true,
          minQty: true,
          stepQty: true,
          maxQty: true,
          imageUrl: true,
          isActive: true,
          category: { select: { isActive: true } },
        },
      })
    : [];
  const productById = new Map(products.map((product) => [product.id, product]));

  const lines: QuoteLine[] = requested.map(({ productId, quantity }) => {
    const product = productById.get(productId);
    if (!product || !product.isActive || !product.category.isActive) {
      return {
        productId,
        name: "Unavailable item",
        unit: "KG",
        imageUrl: null,
        unitPricePaise: 0,
        quantity,
        lineTotalPaise: 0,
        minQty: 1,
        stepQty: 1,
        maxQty: 1,
        status: "REMOVED",
        message: "No longer available",
      };
    }
    const unit: Unit = isUnit(product.unit) ? product.unit : "KG";
    const base = {
      productId,
      name: product.name,
      unit,
      imageUrl: product.imageUrl,
      unitPricePaise: product.pricePaise,
      quantity,
      minQty: product.minQty,
      stepQty: product.stepQty,
      maxQty: product.maxQty,
    };
    const problem = quantityProblem(product, unit, quantity);
    if (problem) {
      return { ...base, lineTotalPaise: 0, status: "INVALID", message: problem };
    }
    return {
      ...base,
      lineTotalPaise: lineTotalPaise(product.pricePaise, quantity, unit),
      status: "OK",
      message: null,
    };
  });

  if (lines.some((line) => line.status === "REMOVED")) {
    problems.push("Some items are no longer available. Remove them to continue.");
  }
  if (lines.some((line) => line.status === "INVALID")) {
    problems.push("Check the highlighted quantities in your cart.");
  }

  let store: Store | null = null;
  let area: ServiceArea | null = null;
  let storeProducts = new Map<string, { isAvailable: boolean; stockQty: number | null }>();

  const pincode = params.pincode;
  if (!pincode || !isValidPincode(pincode)) {
    problems.push("Enter your delivery pincode to check delivery.");
  } else {
    const candidates = await tx.serviceArea.findMany({
      where: { pincode, isActive: true, store: { isActive: true, isAcceptingOrders: true } },
      include: { store: true },
      orderBy: { extraMinutes: "asc" },
    });

    if (candidates.length === 0) {
      problems.push(`We don't deliver to ${pincode} yet.`);
    } else {
      const activeIds = lines.filter((line) => line.status === "OK").map((line) => line.productId);
      let chosen: { area: (typeof candidates)[number]; rows: Map<string, { isAvailable: boolean; stockQty: number | null }> } | null = null;
      let bestMissing: string[] | null = null;

      for (const candidate of candidates) {
        const rows = activeIds.length
          ? await tx.storeProduct.findMany({
              where: { storeId: candidate.storeId, productId: { in: activeIds } },
              select: { productId: true, isAvailable: true, stockQty: true },
            })
          : [];
        const rowMap = new Map(rows.map((row) => [row.productId, row]));
        const missing = activeIds.filter((productId) => {
          const row = rowMap.get(productId);
          const quantity = lines.find((line) => line.productId === productId)?.quantity ?? 0;
          return !row || !row.isAvailable || (row.stockQty !== null && row.stockQty < quantity);
        });
        if (missing.length === 0) {
          chosen = { area: candidate, rows: rowMap };
          break;
        }
        if (bestMissing === null || missing.length < bestMissing.length) bestMissing = missing;
      }

      if (chosen) {
        area = chosen.area;
        store = chosen.area.store;
        storeProducts = chosen.rows;
      } else {
        const missingIds = new Set(bestMissing ?? []);
        for (const line of lines) {
          if (line.status === "OK" && missingIds.has(line.productId)) {
            line.status = "UNAVAILABLE";
            line.message = "Out of stock in your area";
          }
        }
        problems.push("Some items are out of stock in your area. Remove them to continue.");
      }
    }
  }

  const okLines = lines.filter((line): line is OkLine => line.status === "OK");
  const subtotalPaise = okLines.reduce((sum, line) => sum + line.lineTotalPaise, 0);

  let asap: AsapOption | null = null;
  let slots: DeliverySlot[] = [];
  let hours: StoreHours | null = null;

  if (store && area) {
    hours = {
      opensAt: store.opensAt,
      closesAt: store.closesAt,
      prepMinutes: store.prepMinutes,
      travelMinutes: store.travelMinutes,
      slotMinutes: store.slotMinutes,
      slotCapacity: store.slotCapacity,
    };
    const dayStart = businessDayStart(now.getTime());
    const bookings = await tx.order.groupBy({
      by: ["windowStart"],
      where: {
        storeId: store.id,
        status: { not: "CANCELLED" },
        windowStart: { gte: new Date(dayStart), lt: new Date(addDays(dayStart, DELIVERY_DAYS_AHEAD)) },
      },
      _count: { _all: true },
    });
    const booked = new Map<number, number>(bookings.map((row) => [row.windowStart.getTime(), row._count._all]));
    asap = computeAsap(now, hours, area.extraMinutes, booked);
    slots = buildSlots(now, hours, area.extraMinutes, booked);
  }

  let couponRow: CartEvaluation["couponRow"] = null;
  let couponView: QuoteView["coupon"] = null;
  let discountPaise = 0;
  if (params.couponCode) {
    const code = params.couponCode.trim().toUpperCase();
    const row = code ? await tx.coupon.findUnique({ where: { code } }) : null;
    if (!row) {
      couponView = { code, applied: false, message: "That coupon code is not valid." };
    } else {
      const result = evaluateCoupon(toCouponRule(row), subtotalPaise, now);
      if (result.ok) {
        discountPaise = result.discountPaise;
        couponRow = { id: row.id, code: row.code, usedCount: row.usedCount };
        couponView = { code: row.code, applied: true, message: `${formatPaise(result.discountPaise)} off applied` };
      } else {
        couponView = { code: row.code, applied: false, message: result.message };
      }
    }
  }

  const totals = computeTotals({
    subtotalPaise,
    deliveryFeePaise: area ? (area.deliveryFeePaise ?? store?.deliveryFeePaise ?? 0) : 0,
    freeDeliveryAbovePaise: store?.freeDeliveryAbovePaise ?? 0,
    minOrderPaise: store?.minOrderPaise ?? 0,
    discountPaise,
  });

  if (totals.belowMinOrder) {
    problems.push(`Minimum order is ${formatPaise(store?.minOrderPaise ?? 0)}. Add ${formatPaise(totals.minOrderShortfallPaise)} more.`);
  }
  if (!settings.orderingEnabled) {
    problems.push("We are not taking orders right now. Please check back soon.");
  }

  const hasSlot = slots.some((slot) => !slot.full);
  const canCheckout =
    settings.orderingEnabled &&
    store !== null &&
    lines.length > 0 &&
    okLines.length === lines.length &&
    !totals.belowMinOrder &&
    (asap?.available === true || hasSlot);

  const view: QuoteView = {
    lines,
    pincode,
    store: store && hours ? { id: store.id, name: store.name, etaMinutes: etaMinutesFor(hours, area?.extraMinutes ?? 0) } : null,
    problems,
    subtotalPaise: totals.subtotalPaise,
    discountPaise: totals.discountPaise,
    deliveryFeePaise: totals.deliveryFeePaise,
    deliveryFeeKnown: store !== null,
    totalPaise: totals.totalPaise,
    isFreeDelivery: totals.isFreeDelivery,
    freeDeliveryRemainingPaise: totals.freeDeliveryRemainingPaise,
    freeDeliveryAbovePaise: store?.freeDeliveryAbovePaise ?? 0,
    minOrderPaise: store?.minOrderPaise ?? 0,
    belowMinOrder: totals.belowMinOrder,
    minOrderShortfallPaise: totals.minOrderShortfallPaise,
    coupon: couponView,
    delivery:
      asap && store
        ? {
            asap: {
              available: asap.available,
              closed: asap.closed,
              full: asap.full,
              etaMinutes: asap.etaMinutes,
              estimatedAt: asap.estimatedAt.toISOString(),
              windowStart: asap.windowStart.toISOString(),
              windowEnd: asap.windowEnd.toISOString(),
            },
            slots: slots.map((slot) => ({
              windowStart: slot.windowStart.toISOString(),
              windowEnd: slot.windowEnd.toISOString(),
              dayLabel: slot.dayLabel,
              label: slot.label,
              full: slot.full,
              remaining: Math.max(0, slot.capacity - slot.booked),
            })),
          }
        : null,
    orderingEnabled: settings.orderingEnabled,
    canCheckout,
  };

  return { view, okLines, store, storeProducts, couponRow, asap, slots };
}

export async function quoteCart(params: {
  lines: CartRequestLine[];
  pincode: string | null;
  couponCode?: string;
}): Promise<QuoteView> {
  const evaluation = await evaluateCart(db, { ...params, now: new Date() });
  return evaluation.view;
}

export type PlaceOrderResult = { orderId: string; number: string; replayed: boolean };

async function createOrderTx(tx: Tx, userId: string, input: PlaceOrderInput) {
  const address = await tx.address.findFirst({ where: { id: input.addressId, userId } });
  if (!address) throw new CheckoutError("We could not find that address. Please choose another.");

  const now = new Date();
  const evaluation = await evaluateCart(tx, {
    lines: input.items,
    pincode: address.pincode,
    couponCode: input.couponCode,
    now,
  });
  const { view, store, okLines } = evaluation;

  if (!view.orderingEnabled) throw new CheckoutError("We are not taking orders right now. Please try again later.");
  if (!store) throw new CheckoutError(view.problems[0] ?? "We cannot deliver to your address right now.");
  if (!view.canCheckout) throw new CheckoutError(view.problems[0] ?? "Some items in your cart need attention.");
  if (input.couponCode && view.coupon && !view.coupon.applied) throw new CheckoutError(view.coupon.message);
  if (input.paymentMethod === "UPI" && !(await getSettings()).upiId) {
    throw new CheckoutError("UPI on delivery is not available right now. Please choose cash on delivery.");
  }

  let windowStart: Date;
  let windowEnd: Date;
  let estimatedAt: Date;
  if (input.deliveryType === "ASAP") {
    const asap = evaluation.asap;
    if (!asap || !asap.available) {
      throw new CheckoutError("Express delivery is not available right now. Please choose a time slot.");
    }
    windowStart = asap.windowStart;
    windowEnd = asap.windowEnd;
    estimatedAt = asap.estimatedAt;
  } else {
    const requested = new Date(input.windowStart ?? "").getTime();
    const slot = evaluation.slots.find((candidate) => candidate.windowStart.getTime() === requested);
    if (!slot || slot.full) {
      throw new CheckoutError("That delivery time is no longer available. Please pick another.");
    }
    windowStart = slot.windowStart;
    windowEnd = slot.windowEnd;
    estimatedAt = slot.windowEnd;
  }

  // Conditional decrement: succeeds only if enough stock is still there at write time.
  for (const line of okLines) {
    const row = evaluation.storeProducts.get(line.productId);
    if (!row || row.stockQty === null) continue;
    const result = await tx.storeProduct.updateMany({
      where: { storeId: store.id, productId: line.productId, stockQty: { gte: line.quantity } },
      data: { stockQty: { decrement: line.quantity } },
    });
    if (result.count !== 1) {
      throw new CheckoutError(`${line.name} just sold out. Please review your cart.`);
    }
  }

  const discountPaise = view.discountPaise;
  let appliedCoupon: string | null = null;
  if (discountPaise > 0 && evaluation.couponRow) {
    const result = await tx.coupon.updateMany({
      where: { id: evaluation.couponRow.id, usedCount: evaluation.couponRow.usedCount },
      data: { usedCount: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new CheckoutError("This coupon was just used up. Remove it and try again.");
    }
    appliedCoupon = evaluation.couponRow.code;
  }

  const addressLine = address.landmark ? `${address.line1}, ${address.landmark}` : address.line1;

  return tx.order.create({
    data: {
      number: generateOrderNumber(),
      userId,
      storeId: store.id,
      status: "PLACED",
      paymentMethod: input.paymentMethod,
      paymentStatus: "PENDING",
      deliveryType: input.deliveryType,
      windowStart,
      windowEnd,
      estimatedAt,
      couponCode: appliedCoupon,
      subtotalPaise: view.subtotalPaise,
      deliveryFeePaise: view.deliveryFeePaise,
      discountPaise,
      totalPaise: view.totalPaise,
      contactName: address.fullName,
      contactPhone: address.phone,
      addressLine,
      locality: address.locality,
      city: address.city,
      pincode: address.pincode,
      notes: input.notes?.trim() || null,
      idempotencyKey: input.idempotencyKey,
      items: {
        create: okLines.map((line) => ({
          productId: line.productId,
          nameSnapshot: line.name,
          unit: line.unit,
          unitPricePaise: line.unitPricePaise,
          quantity: line.quantity,
          lineTotalPaise: line.lineTotalPaise,
        })),
      },
      events: {
        create: {
          note:
            input.deliveryType === "ASAP"
              ? `Express delivery, estimated ${formatTime(estimatedAt)}`
              : `Delivery window ${formatWindow(windowStart, windowEnd)}`,
          status: "PLACED",
          actor: "CUSTOMER",
        },
      },
    },
    select: { id: true, number: true },
  });
}

export async function placeOrder(userId: string, input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const existing = await db.order.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: input.idempotencyKey } },
    select: { id: true, number: true },
  });
  if (existing) return { orderId: existing.id, number: existing.number, replayed: true };

  try {
    const order = await db.$transaction((tx) => createOrderTx(tx, userId, input));
    return { orderId: order.id, number: order.number, replayed: false };
  } catch (error) {
    // Two identical submissions raced. The second one gets the first order back.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const again = await db.order.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey: input.idempotencyKey } },
        select: { id: true, number: true },
      });
      if (again) return { orderId: again.id, number: again.number, replayed: true };
    }
    throw error;
  }
}
