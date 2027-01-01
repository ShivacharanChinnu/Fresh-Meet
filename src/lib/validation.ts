import { z } from "zod";
import { UNITS } from "./units";
import { ORDER_STATUSES } from "./order-status";
import { PINCODE_REGEX } from "./pincode";

// Indian mobile numbers: 10 digits starting 6-9, accepted with +91, 91 or 0 prefixes.
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[\s()-]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

export const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const UPLOAD_PATH_REGEX = /^\/uploads\/[a-z0-9-]+\.(jpg|png|webp)$/;

const text = (max: number, min = 0) => z.string().trim().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

export const phoneField = z
  .string()
  .refine((value) => normalizePhone(value) !== null, "Enter a valid 10-digit mobile number");

export const mobileInput = z.object({ phone: phoneField });

export const pincodeField = z.string().trim().regex(PINCODE_REGEX, "Enter a valid 6-digit pincode");

export const locationInput = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});
export { PINCODE_REGEX };

export const otpRequestInput = z.object({ phone: phoneField });

export const otpVerifyInput = z.object({
  phone: phoneField,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const profileInput = z.object({
  name: text(60, 2),
  email: z.union([z.email("Enter a valid email address"), z.literal("")]),
});

export const addressInput = z.object({
  id: z.string().min(1).max(40).optional(),
  label: z.enum(["Home", "Work", "Other"]),
  fullName: text(60, 2),
  phone: phoneField,
  line1: text(140, 5),
  landmark: optionalText(120),
  locality: text(80, 2),
  city: text(60, 2),
  pincode: pincodeField,
});

export const cartLineInput = z.object({
  productId: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(100000),
});

export const quoteInput = z.object({
  items: z.array(cartLineInput).max(50),
  addressId: z.string().min(1).max(40).optional(),
  couponCode: z.string().trim().max(30).optional(),
});

export const placeOrderInput = z
  .object({
    items: z.array(cartLineInput).min(1, "Your cart is empty").max(50),
    addressId: z.string().min(1, "Choose a delivery address").max(40),
    deliveryType: z.enum(["ASAP", "SCHEDULED"]),
    windowStart: z.iso.datetime().optional(),
    paymentMethod: z.enum(["COD", "UPI"]),
    notes: optionalText(300),
    couponCode: z.string().trim().max(30).optional(),
    idempotencyKey: z.string().min(8).max(64),
  })
  .refine((value) => value.deliveryType === "ASAP" || value.windowStart !== undefined, {
    message: "Choose a delivery time",
    path: ["windowStart"],
  });

export const productInput = z
  .object({
    id: z.string().min(1).max(40).optional(),
    name: text(120, 2),
    slug: z
      .string()
      .trim()
      .max(120)
      .regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and dashes")
      .optional(),
    description: optionalText(1000),
    servingHint: optionalText(80),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (value) => value === "" || value.startsWith("https://") || UPLOAD_PATH_REGEX.test(value),
        "Use an uploaded image or an https:// link",
      )
      .optional(),
    categoryId: z.string().min(1, "Choose a group").max(40),
    unit: z.enum(UNITS),
    priceRupees: z.number().min(1, "Price must be at least ₹1").max(100000),
    minQty: z.number().int().min(1).max(100000),
    stepQty: z.number().int().min(1).max(100000),
    maxQty: z.number().int().min(1).max(1000000),
    tags: optionalText(200),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
    sortOrder: z.number().int().min(0).max(100000),
  })
  .refine((value) => value.maxQty >= value.minQty, {
    message: "Maximum must be at least the minimum",
    path: ["maxQty"],
  })
  .refine((value) => value.stepQty <= value.maxQty, {
    message: "Step must not exceed the maximum",
    path: ["stepQty"],
  });

export const categoryInput = z.object({
  id: z.string().min(1).max(40).optional(),
  name: text(60, 2),
  slug: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and dashes")
    .optional(),
  description: optionalText(200),
  icon: z.enum(["beef", "drumstick", "egg", "milk", "leaf", "chef-hat"]).optional(),
  accent: z.enum(["rose", "amber", "orange", "sky", "emerald", "stone"]).optional(),
  parentId: z.string().min(1).max(40).nullable(),
  isActive: z.boolean(),
  isComingSoon: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});

export const storeInput = z
  .object({
    id: z.string().min(1).max(40).optional(),
    name: text(80, 2),
    phone: phoneField,
    addressLine: text(160, 5),
    locality: text(80, 2),
    city: text(60, 2),
    pincode: pincodeField,
    opensAt: z.string().regex(HHMM_REGEX, "Use HH:mm, e.g. 08:00"),
    closesAt: z.string().regex(HHMM_REGEX, "Use HH:mm, e.g. 21:00"),
    prepMinutes: z.number().int().min(0).max(240),
    travelMinutes: z.number().int().min(0).max(240),
    slotMinutes: z.union([z.literal(15), z.literal(30), z.literal(60)]),
    slotCapacity: z.number().int().min(1).max(500),
    minOrderRupees: z.number().min(0).max(100000),
    deliveryFeeRupees: z.number().min(0).max(5000),
    freeDeliveryAboveRupees: z.number().min(0).max(100000),
    isActive: z.boolean(),
    isAcceptingOrders: z.boolean(),
  })
  .refine((value) => value.closesAt > value.opensAt, {
    message: "Closing time must be after opening time",
    path: ["closesAt"],
  });

export const serviceAreaInput = z.object({
  storeId: z.string().min(1).max(40),
  pincode: pincodeField,
  locality: optionalText(80),
  extraMinutes: z.number().int().min(0).max(180),
  deliveryFeeRupees: z.number().min(0).max(5000).nullable(),
  isActive: z.boolean(),
});

export const inventoryInput = z.object({
  storeId: z.string().min(1).max(40),
  rows: z
    .array(
      z.object({
        productId: z.string().min(1).max(40),
        isAvailable: z.boolean(),
        stockUnits: z.number().min(0).max(100000).nullable(),
      }),
    )
    .max(1000),
});

export const couponInput = z
  .object({
    id: z.string().min(1).max(40).optional(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,20}$/, "Use 3-20 letters or numbers"),
    title: text(80, 2),
    kind: z.enum(["PERCENT", "FLAT"]),
    value: z.number().int().min(1).max(100000),
    maxDiscountRupees: z.number().min(1).max(100000).nullable(),
    minOrderRupees: z.number().min(0).max(100000),
    usageLimit: z.number().int().min(1).max(1000000).nullable(),
    expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    isActive: z.boolean(),
  })
  .refine((value) => value.kind === "FLAT" || value.value <= 100, {
    message: "Percent discount cannot exceed 100",
    path: ["value"],
  });

export const settingsInput = z.object({
  orderingEnabled: z.boolean(),
  upiId: z
    .string()
    .trim()
    .max(100)
    .regex(/^$|^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/, "Enter a valid UPI ID, e.g. name@bank"),
});

export const priceUpdateInput = z.object({
  updates: z
    .array(
      z.object({
        productId: z.string().min(1).max(40),
        priceRupees: z.number().min(1).max(100000),
      }),
    )
    .min(1)
    .max(500),
});

export const orderStatusInput = z.object({
  orderId: z.string().min(1).max(40),
  status: z.enum(ORDER_STATUSES),
  note: optionalText(200),
});

export const cancelOrderInput = z.object({
  orderId: z.string().min(1).max(40),
  reason: optionalText(200),
});

export type QuoteInput = z.infer<typeof quoteInput>;
export type PlaceOrderInput = z.infer<typeof placeOrderInput>;
export type ProductInput = z.infer<typeof productInput>;
export type CategoryInput = z.infer<typeof categoryInput>;
export type StoreInput = z.infer<typeof storeInput>;
export type ServiceAreaInput = z.infer<typeof serviceAreaInput>;
export type InventoryInput = z.infer<typeof inventoryInput>;
export type CouponInput = z.infer<typeof couponInput>;
export type SettingsInput = z.infer<typeof settingsInput>;
export type AddressInput = z.infer<typeof addressInput>;

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
