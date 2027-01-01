"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getAdminOrNull } from "@/lib/auth/session";
import { SETTINGS_TAG } from "@/lib/config";
import { writeAudit } from "@/lib/audit";
import { rupeesToPaise } from "@/lib/money";
import { firstIssue, couponInput, settingsInput, type CouponInput, type SettingsInput } from "@/lib/validation";

export async function saveCoupon(input: CouponInput): Promise<ActionResult<{ id: string }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = couponInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;

  const existing = await db.coupon.findUnique({ where: { code: data.code }, select: { id: true } });
  if (existing) return fail(`The code ${data.code} already exists.`);

  // Expiry is the end of the chosen day in Indian Standard Time.
  let expiresAt: Date | null = null;
  if (data.expiresOn) {
    expiresAt = new Date(`${data.expiresOn}T23:59:59+05:30`);
    if (Number.isNaN(expiresAt.getTime())) return fail("Choose a valid expiry date.");
  }

  const coupon = await db.$transaction(async (tx) => {
    const created = await tx.coupon.create({
      data: {
        code: data.code,
        title: data.title,
        kind: data.kind,
        value: data.kind === "PERCENT" ? data.value : rupeesToPaise(data.value),
        maxDiscountPaise: data.kind === "PERCENT" && data.maxDiscountRupees ? rupeesToPaise(data.maxDiscountRupees) : null,
        minOrderPaise: rupeesToPaise(data.minOrderRupees),
        usageLimit: data.usageLimit,
        expiresAt,
        isActive: data.isActive,
      },
      select: { id: true, code: true },
    });
    await writeAudit(
      {
        actorId: admin.id,
        action: "coupon.create",
        entityType: "Coupon",
        entityId: created.id,
        summary: `Created coupon ${created.code}`,
      },
      tx,
    );
    return created;
  });

  return ok({ id: coupon.id });
}

export async function toggleCoupon(id: string, isActive: boolean): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const coupon = await db.coupon.findUnique({ where: { id }, select: { code: true } });
  if (!coupon) return fail("Coupon not found.");

  await db.$transaction(async (tx) => {
    await tx.coupon.update({ where: { id }, data: { isActive } });
    await writeAudit(
      {
        actorId: admin.id,
        action: "coupon.toggle",
        entityType: "Coupon",
        entityId: id,
        summary: `${isActive ? "Enabled" : "Disabled"} coupon ${coupon.code}`,
      },
      tx,
    );
  });
  return ok();
}

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = settingsInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;

  const entries: Array<[string, string]> = [
    ["announcement", data.announcement],
    ["ordering_enabled", data.orderingEnabled ? "true" : "false"],
    ["upi_id", data.upiId],
  ];

  await db.$transaction([
    ...entries.map(([key, value]) =>
      db.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    ),
    db.auditLog.create({
      data: {
        actorId: admin.id,
        action: "settings.save",
        entityType: "Setting",
        summary: `Saved settings (ordering ${data.orderingEnabled ? "on" : "off"})`,
      },
    }),
  ]);

  updateTag(SETTINGS_TAG);
  return ok();
}
