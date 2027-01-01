"use server";

import { updateTag } from "next/cache";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import { db } from "@/lib/db";
import { CheckoutError, placeOrder, quoteCart, type QuoteView } from "@/lib/checkout";
import { INVENTORY_TAG } from "@/lib/config";
import { OrderError } from "@/lib/orders";
import { getDeliveryPincode } from "@/lib/request";
import { firstIssue, placeOrderInput, quoteInput, type PlaceOrderInput, type QuoteInput } from "@/lib/validation";

// Prices are recomputed here on every call. The client only ever sends product IDs and quantities.
export async function getQuote(input: QuoteInput): Promise<ActionResult<QuoteView>> {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  let pincode = await getDeliveryPincode();
  if (parsed.data.addressId) {
    const user = await getCurrentUser();
    if (!user) return fail("Please sign in to use a saved address.");
    const address = await db.address.findFirst({
      where: { id: parsed.data.addressId, userId: user.id },
      select: { pincode: true },
    });
    if (!address) return fail("That address could not be found.");
    pincode = address.pincode;
  }

  const view = await quoteCart({
    lines: parsed.data.items,
    pincode,
    couponCode: parsed.data.couponCode,
  });
  return ok(view);
}

export async function submitOrder(input: PlaceOrderInput): Promise<ActionResult<{ orderId: string; number: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in to place your order.");

  const limit = rateLimit(`order:${user.id}`, 8, 10 * 60_000);
  if (!limit.allowed) return fail("You are placing orders too quickly. Please wait a moment.");

  const parsed = placeOrderInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  try {
    const result = await placeOrder(user.id, parsed.data);
    if (!result.replayed) updateTag(INVENTORY_TAG);
    return ok({ orderId: result.orderId, number: result.number });
  } catch (error) {
    if (error instanceof CheckoutError || error instanceof OrderError) return fail(error.message);
    console.error("Order placement failed", error);
    return fail("Something went wrong while placing your order. Please try again.");
  }
}
