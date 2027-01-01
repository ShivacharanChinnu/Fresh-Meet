"use server";

import { db } from "@/lib/db";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth/session";
import { addressInput, firstIssue, type AddressInput } from "@/lib/validation";

const MAX_ADDRESSES = 10;

export async function saveAddress(input: AddressInput): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in to manage addresses.");

  const parsed = addressInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;
  const fields = {
    label: data.label,
    fullName: data.fullName,
    phone: data.phone,
    line1: data.line1,
    landmark: data.landmark ? data.landmark : null,
    locality: data.locality,
    city: data.city,
    pincode: data.pincode,
  };

  if (data.id) {
    const result = await db.address.updateMany({ where: { id: data.id, userId: user.id }, data: fields });
    if (result.count !== 1) return fail("That address could not be found.");
    return ok({ id: data.id });
  }

  const count = await db.address.count({ where: { userId: user.id } });
  if (count >= MAX_ADDRESSES) return fail(`You can save up to ${MAX_ADDRESSES} addresses.`);

  const created = await db.address.create({ data: { ...fields, userId: user.id }, select: { id: true } });
  return ok({ id: created.id });
}

export async function deleteAddress(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in to manage addresses.");
  await db.address.deleteMany({ where: { id, userId: user.id } });
  return ok();
}
