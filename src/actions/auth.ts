"use server";

import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import { generateOtpCode, hashOtp, otpMatches } from "@/lib/auth/otp";
import { sendOtpSms } from "@/lib/auth/sms";
import { rateLimit } from "@/lib/auth/rate-limit";
import { getClientIp, PINCODE_COOKIE } from "@/lib/request";
import { isValidPincode } from "@/lib/pincode";
import { getAreaAvailability } from "@/lib/catalog";
import { reverseGeocodePincode, type LocationFailure } from "@/lib/geocode";
import { OTP_MAX_ATTEMPTS, OTP_TTL_MINUTES, PINCODE_COOKIE_DAYS } from "@/lib/config";
import { locationInput, mobileInput, normalizePhone, otpRequestInput, otpVerifyInput, profileInput, firstIssue } from "@/lib/validation";

export async function requestOtp(input: { phone: string }): Promise<ActionResult<{ resendInSeconds: number }>> {
  const parsed = otpRequestInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return fail("Enter a valid 10-digit mobile number");

  // Counted in the database, so the limit holds across serverless instances. Every code can cost an SMS.
  const recentCodes = await db.otpChallenge.count({
    where: { phone, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } },
  });
  if (recentCodes >= 3) return fail("Too many codes requested. Please try again in 10 minutes.");
  const perIp = rateLimit(`otp-request:ip:${await getClientIp()}`, 20, 60 * 60_000);
  if (!perIp.allowed) return fail("Too many requests from this network. Please try again later.");

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60_000);
  await db.$transaction([
    db.otpChallenge.updateMany({ where: { phone, consumedAt: null }, data: { consumedAt: new Date() } }),
    db.otpChallenge.create({ data: { phone, codeHash: hashOtp(phone, code), expiresAt } }),
  ]);

  try {
    await sendOtpSms(phone, code);
  } catch (error) {
    console.error("OTP delivery failed", error);
    return fail("We could not send the code right now. Please try again shortly.");
  }
  return ok({ resendInSeconds: 30 });
}

export async function verifyOtp(input: {
  phone: string;
  code: string;
}): Promise<ActionResult<{ role: string }>> {
  const parsed = otpVerifyInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return fail("Enter a valid 10-digit mobile number");

  const limit = rateLimit(`otp-verify:phone:${phone}`, 10, 15 * 60_000);
  if (!limit.allowed) return fail("Too many attempts. Please wait a few minutes and try again.");

  const challenge = await db.otpChallenge.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!challenge || challenge.expiresAt.getTime() < Date.now()) {
    return fail("This code has expired. Request a new one.");
  }
  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    return fail("Too many wrong attempts. Request a new code.");
  }

  await db.otpChallenge.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
  if (!otpMatches(phone, parsed.data.code, challenge.codeHash)) {
    const left = OTP_MAX_ATTEMPTS - challenge.attempts - 1;
    return fail(left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} left.` : "Incorrect code. Request a new one.");
  }

  const consumed = await db.otpChallenge.updateMany({
    where: { id: challenge.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (consumed.count !== 1) return fail("This code was already used. Request a new one.");

  const now = new Date();
  const user = await db.user.upsert({
    where: { phone },
    create: { phone, lastLoginAt: now },
    update: { lastLoginAt: now },
    select: { id: true, role: true, isActive: true },
  });
  if (!user.isActive) return fail("This account is disabled. Please contact the store.");

  await createSession(user.id);
  return ok({ role: user.role });
}

export async function logout(): Promise<ActionResult> {
  await destroySession();
  return ok();
}

export async function updateProfile(input: { name: string; email: string }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in again.");
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, email: parsed.data.email || null },
  });
  return ok();
}

const PHONE_TAKEN_MESSAGE = "That mobile number is already linked to another account. Please contact us for help.";

export async function saveMobileNumber(input: { phone: string }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in again.");
  const parsed = mobileInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  if (user.phone) return ok();

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return fail("Enter a valid 10-digit mobile number");
  const taken = await db.user.findUnique({ where: { phone }, select: { id: true } });
  if (taken && taken.id !== user.id) return fail(PHONE_TAKEN_MESSAGE);

  try {
    await db.user.update({ where: { id: user.id }, data: { phone } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return fail(PHONE_TAKEN_MESSAGE);
    throw error;
  }
  return ok();
}

type DeliveryResult = { serviceable: boolean; etaMinutes: number | null; storeNames: string[] };

const LOCATION_FAILURE_MESSAGES: Record<LocationFailure, string> = {
  outside_india: "Your location is outside India. Please type your pincode.",
  no_pincode: "We found your place but not its pincode. Please type it.",
  busy: "Please wait a moment and try again.",
  unavailable: "We could not find your location right now. Please type your pincode.",
};

async function applyPincode(value: string): Promise<DeliveryResult> {
  const store = await cookies();
  store.set(PINCODE_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PINCODE_COOKIE_DAYS * 24 * 60 * 60,
  });

  const availability = await getAreaAvailability(value);
  return {
    serviceable: availability.serviceable,
    etaMinutes: availability.etaMinutes,
    storeNames: availability.storeNames,
  };
}

export async function setDeliveryPincode(pincode: string): Promise<ActionResult<DeliveryResult>> {
  const value = pincode.trim();
  if (!isValidPincode(value)) return fail("Enter a valid 6-digit pincode");
  return ok(await applyPincode(value));
}

export async function setDeliveryPincodeFromLocation(
  input: { lat: number; lng: number },
): Promise<ActionResult<DeliveryResult & { pincode: string }>> {
  const parsed = locationInput.safeParse(input);
  if (!parsed.success) return fail("We could not read your location. Please type your pincode.");

  const lookup = await reverseGeocodePincode(parsed.data.lat, parsed.data.lng);
  if (!lookup.ok) return fail(LOCATION_FAILURE_MESSAGES[lookup.reason]);
  return ok({ pincode: lookup.pincode, ...(await applyPincode(lookup.pincode)) });
}

export async function clearDeliveryPincode(): Promise<ActionResult> {
  const store = await cookies();
  store.delete(PINCODE_COOKIE);
  return ok();
}
