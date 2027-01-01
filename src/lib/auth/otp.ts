import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set to at least 32 characters in production");
  }
  return "development-only-secret-do-not-use-in-production";
}

export function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(phone: string, code: string): string {
  return createHmac("sha256", getAuthSecret()).update(`${phone}:${code}`).digest("hex");
}

export function otpMatches(phone: string, code: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashOtp(phone, code));
  const expected = Buffer.from(expectedHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
