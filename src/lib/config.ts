// Brand and business-wide constants. Edit here to rebrand or change defaults.

export const BRAND = {
  name: "Taaza Maans",
  shortName: "Taaza",
  tagline: "Fresh meat, delivered home",
  description:
    "Fresh goat, mutton and chicken, cut the way you like it and delivered to your home. Pay cash or UPI when it arrives.",
  supportPhone: "+91 90000 00000",
  supportEmail: "hello@taazamaans.example",
  orderPrefix: "TM",
} as const;

// Business operates on Indian Standard Time. IST has no daylight saving, so a fixed offset is exact.
export const BUSINESS_TZ_OFFSET_MINUTES = 330;
export const BUSINESS_TIMEZONE = "Asia/Kolkata";

export const CURRENCY = "INR";

export const DELIVERY_DAYS_AHEAD = 3;
export const ETA_ROUNDING_MINUTES = 5;

export const OTP_TTL_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const SESSION_DAYS = 30;
export const PINCODE_COOKIE_DAYS = 90;

export const CATALOG_TAG = "catalog";
export const INVENTORY_TAG = "inventory";
export const SETTINGS_TAG = "settings";
