"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getAdminOrNull } from "@/lib/auth/session";
import { INVENTORY_TAG } from "@/lib/config";
import { writeAudit } from "@/lib/audit";
import { rupeesToPaise } from "@/lib/money";
import { findFreeSlug } from "@/lib/slugs";
import { slugify } from "@/lib/utils";
import { changeOrderStatus, OrderError } from "@/lib/orders";
import { normalizePhone } from "@/lib/validation";
import { isUnit, toBaseQuantity } from "@/lib/units";
import {
  firstIssue,
  inventoryInput,
  orderStatusInput,
  serviceAreaInput,
  storeInput,
  type InventoryInput,
  type ServiceAreaInput,
  type StoreInput,
} from "@/lib/validation";

export async function saveStore(input: StoreInput): Promise<ActionResult<{ id: string }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = storeInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;
  const phone = normalizePhone(data.phone);
  if (!phone) return fail("Enter a valid store phone number");

  const fields = {
    name: data.name,
    phone,
    addressLine: data.addressLine,
    locality: data.locality,
    city: data.city,
    pincode: data.pincode,
    opensAt: data.opensAt,
    closesAt: data.closesAt,
    prepMinutes: data.prepMinutes,
    travelMinutes: data.travelMinutes,
    slotMinutes: data.slotMinutes,
    slotCapacity: data.slotCapacity,
    minOrderPaise: rupeesToPaise(data.minOrderRupees),
    deliveryFeePaise: rupeesToPaise(data.deliveryFeeRupees),
    freeDeliveryAbovePaise: rupeesToPaise(data.freeDeliveryAboveRupees),
    isActive: data.isActive,
    isAcceptingOrders: data.isAcceptingOrders,
  };

  const saved = await db.$transaction(async (tx) => {
    let store;
    if (data.id) {
      store = await tx.store.update({ where: { id: data.id }, data: fields });
    } else {
      const slug = await findFreeSlug(slugify(data.name), async (candidate) => {
        return (await tx.store.findUnique({ where: { slug: candidate }, select: { id: true } })) !== null;
      });
      store = await tx.store.create({ data: { ...fields, slug } });
    }
    await writeAudit(
      {
        actorId: admin.id,
        action: data.id ? "store.update" : "store.create",
        entityType: "Store",
        entityId: store.id,
        summary: `${data.id ? "Updated" : "Added"} store ${fields.name}`,
      },
      tx,
    );
    return store;
  });

  updateTag(INVENTORY_TAG);
  return ok({ id: saved.id });
}

export async function toggleStoreAccepting(storeId: string, isAcceptingOrders: boolean): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const store = await db.store.findUnique({ where: { id: storeId }, select: { name: true } });
  if (!store) return fail("Store not found.");

  await db.$transaction(async (tx) => {
    await tx.store.update({ where: { id: storeId }, data: { isAcceptingOrders } });
    await writeAudit(
      {
        actorId: admin.id,
        action: "store.accepting",
        entityType: "Store",
        entityId: storeId,
        summary: `${store.name}: ${isAcceptingOrders ? "accepting" : "paused"} orders`,
      },
      tx,
    );
  });
  updateTag(INVENTORY_TAG);
  return ok();
}

export async function saveServiceArea(input: ServiceAreaInput): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = serviceAreaInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;

  const store = await db.store.findUnique({ where: { id: data.storeId }, select: { name: true } });
  if (!store) return fail("Store not found.");

  const fields = {
    locality: data.locality || null,
    extraMinutes: data.extraMinutes,
    deliveryFeePaise: data.deliveryFeeRupees === null ? null : rupeesToPaise(data.deliveryFeeRupees),
    isActive: data.isActive,
  };

  await db.$transaction(async (tx) => {
    await tx.serviceArea.upsert({
      where: { storeId_pincode: { storeId: data.storeId, pincode: data.pincode } },
      create: { storeId: data.storeId, pincode: data.pincode, ...fields },
      update: fields,
    });
    await writeAudit(
      {
        actorId: admin.id,
        action: "area.save",
        entityType: "ServiceArea",
        entityId: data.storeId,
        summary: `${store.name} now serves ${data.pincode}${data.isActive ? "" : " (paused)"}`,
      },
      tx,
    );
  });
  updateTag(INVENTORY_TAG);
  return ok();
}

export async function deleteServiceArea(areaId: string): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const area = await db.serviceArea.findUnique({
    where: { id: areaId },
    select: { pincode: true, storeId: true, store: { select: { name: true } } },
  });
  if (!area) return fail("Delivery area not found.");

  await db.$transaction(async (tx) => {
    await tx.serviceArea.delete({ where: { id: areaId } });
    await writeAudit(
      {
        actorId: admin.id,
        action: "area.delete",
        entityType: "ServiceArea",
        entityId: area.storeId,
        summary: `${area.store.name} stopped serving ${area.pincode}`,
      },
      tx,
    );
  });
  updateTag(INVENTORY_TAG);
  return ok();
}

export async function saveInventory(input: InventoryInput): Promise<ActionResult<{ updated: number }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = inventoryInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;

  const store = await db.store.findUnique({ where: { id: data.storeId }, select: { name: true } });
  if (!store) return fail("Store not found.");

  const products = await db.product.findMany({
    where: { id: { in: data.rows.map((row) => row.productId) } },
    select: { id: true, unit: true },
  });
  const unitById = new Map(products.map((product) => [product.id, isUnit(product.unit) ? product.unit : "KG"] as const));

  const operations = data.rows
    .filter((row) => unitById.has(row.productId))
    .map((row) => {
      const unit = unitById.get(row.productId)!;
      const stockQty = row.stockUnits === null ? null : toBaseQuantity(unit, row.stockUnits);
      return db.storeProduct.upsert({
        where: { storeId_productId: { storeId: data.storeId, productId: row.productId } },
        create: { storeId: data.storeId, productId: row.productId, isAvailable: row.isAvailable, stockQty },
        update: { isAvailable: row.isAvailable, stockQty },
      });
    });

  await db.$transaction([
    ...operations,
    db.auditLog.create({
      data: {
        actorId: admin.id,
        action: "inventory.save",
        entityType: "Store",
        entityId: data.storeId,
        summary: `Updated stock and availability for ${operations.length} items at ${store.name}`,
      },
    }),
  ]);

  updateTag(INVENTORY_TAG);
  return ok({ updated: operations.length });
}

export async function updateOrderStatus(input: {
  orderId: string;
  status: string;
  note?: string;
}): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = orderStatusInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  try {
    await changeOrderStatus({
      orderId: parsed.data.orderId,
      to: parsed.data.status,
      actor: { type: "ADMIN", userId: admin.id },
      note: parsed.data.note,
    });
    if (parsed.data.status === "CANCELLED") updateTag(INVENTORY_TAG);
    return ok();
  } catch (error) {
    if (error instanceof OrderError) return fail(error.message);
    console.error("Status update failed", error);
    return fail("Could not update the order. Please try again.");
  }
}
