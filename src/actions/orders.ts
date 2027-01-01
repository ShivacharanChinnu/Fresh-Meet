"use server";

import { updateTag } from "next/cache";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth/session";
import { INVENTORY_TAG } from "@/lib/config";
import { changeOrderStatus, OrderError } from "@/lib/orders";
import { cancelOrderInput, firstIssue } from "@/lib/validation";

export async function cancelMyOrder(input: { orderId: string; reason?: string }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in again.");

  const parsed = cancelOrderInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  try {
    await changeOrderStatus({
      orderId: parsed.data.orderId,
      to: "CANCELLED",
      actor: { type: "CUSTOMER", userId: user.id },
      note: parsed.data.reason ?? "Cancelled by customer",
    });
    updateTag(INVENTORY_TAG);
    return ok();
  } catch (error) {
    if (error instanceof OrderError) return fail(error.message);
    console.error("Order cancellation failed", error);
    return fail("We could not cancel this order. Please contact the store.");
  }
}
