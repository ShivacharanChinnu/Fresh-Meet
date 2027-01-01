"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getAdminOrNull } from "@/lib/auth/session";
import { CATALOG_TAG } from "@/lib/config";
import { writeAudit } from "@/lib/audit";
import { rupeesToPaise } from "@/lib/money";
import { findFreeSlug, normalizeTags } from "@/lib/slugs";
import { slugify } from "@/lib/utils";
import { firstIssue, productInput, priceUpdateInput, categoryInput, type ProductInput, type CategoryInput } from "@/lib/validation";

export async function saveProduct(input: ProductInput): Promise<ActionResult<{ id: string }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = productInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;

  const group = await db.category.findUnique({
    where: { id: data.categoryId },
    select: { parentId: true },
  });
  if (!group?.parentId) return fail("Choose a product group, for example Goat → Head & Brain.");

  const pricePaise = rupeesToPaise(data.priceRupees);
  const baseSlug = slugify(data.slug || data.name);
  const slug = await findFreeSlug(baseSlug, async (candidate) => {
    const match = await db.product.findFirst({
      where: { slug: candidate, ...(data.id ? { id: { not: data.id } } : {}) },
      select: { id: true },
    });
    return match !== null;
  });

  const fields = {
    name: data.name,
    slug,
    description: data.description || null,
    servingHint: data.servingHint || null,
    imageUrl: data.imageUrl || null,
    categoryId: data.categoryId,
    unit: data.unit,
    minQty: data.minQty,
    stepQty: data.stepQty,
    maxQty: data.maxQty,
    tags: normalizeTags(data.tags),
    isFeatured: data.isFeatured,
    isActive: data.isActive,
    sortOrder: data.sortOrder,
  };

  if (data.id) {
    const existing = await db.product.findUnique({
      where: { id: data.id },
      select: { pricePaise: true, name: true },
    });
    if (!existing) return fail("That product no longer exists.");

    const priceChanged = existing.pricePaise !== pricePaise;
    await db.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: data.id },
        data: {
          ...fields,
          pricePaise,
          ...(priceChanged ? { priceUpdatedAt: new Date() } : {}),
        },
      });
      if (priceChanged) {
        await tx.priceHistory.create({
          data: { productId: data.id!, oldPricePaise: existing.pricePaise, newPricePaise: pricePaise, changedById: admin.id },
        });
      }
      await writeAudit(
        {
          actorId: admin.id,
          action: "product.update",
          entityType: "Product",
          entityId: data.id,
          summary: `Updated ${fields.name}${priceChanged ? ` (price ${existing.pricePaise / 100} → ${pricePaise / 100})` : ""}`,
        },
        tx,
      );
    });
    updateTag(CATALOG_TAG);
    return ok({ id: data.id! });
  }

  const created = await db.$transaction(async (tx) => {
    const stores = await tx.store.findMany({ where: { isActive: true }, select: { id: true } });
    const product = await tx.product.create({
      data: {
        ...fields,
        pricePaise,
        storeProducts: {
          create: stores.map((store) => ({ storeId: store.id, isAvailable: true, stockQty: null })),
        },
      },
    });
    await writeAudit(
      {
        actorId: admin.id,
        action: "product.create",
        entityType: "Product",
        entityId: product.id,
        summary: `Added ${fields.name} at ${pricePaise / 100}`,
      },
      tx,
    );
    return product;
  });
  updateTag(CATALOG_TAG);
  return ok({ id: created.id });
}

export async function updatePrices(input: {
  updates: Array<{ productId: string; priceRupees: number }>;
}): Promise<ActionResult<{ changed: number }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = priceUpdateInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const ids = parsed.data.updates.map((update) => update.productId);
  const products = await db.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, pricePaise: true },
  });
  const byId = new Map(products.map((product) => [product.id, product]));

  const changes = parsed.data.updates
    .map((update) => {
      const product = byId.get(update.productId);
      const newPricePaise = rupeesToPaise(update.priceRupees);
      return product && product.pricePaise !== newPricePaise
        ? { product, newPricePaise }
        : null;
    })
    .filter((change): change is { product: (typeof products)[number]; newPricePaise: number } => change !== null);

  if (changes.length === 0) return ok({ changed: 0 });

  const now = new Date();
  await db.$transaction(async (tx) => {
    for (const { product, newPricePaise } of changes) {
      await tx.product.update({
        where: { id: product.id },
        data: { pricePaise: newPricePaise, priceUpdatedAt: now },
      });
      await tx.priceHistory.create({
        data: {
          productId: product.id,
          oldPricePaise: product.pricePaise,
          newPricePaise,
          changedById: admin.id,
        },
      });
    }
    const names = changes.slice(0, 5).map((change) => change.product.name).join(", ");
    await writeAudit(
      {
        actorId: admin.id,
        action: "price.bulk-update",
        entityType: "Product",
        summary: `Updated ${changes.length} price${changes.length === 1 ? "" : "s"}: ${names}${changes.length > 5 ? "…" : ""}`,
      },
      tx,
    );
  });

  updateTag(CATALOG_TAG);
  return ok({ changed: changes.length });
}

export async function saveCategory(input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  const parsed = categoryInput.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const data = parsed.data;

  if (data.parentId) {
    if (data.parentId === data.id) return fail("A category cannot be its own parent.");
    const parent = await db.category.findUnique({ where: { id: data.parentId }, select: { parentId: true } });
    if (!parent) return fail("The parent category does not exist.");
    if (parent.parentId) return fail("Groups can only sit under a top-level category such as Goat or Chicken.");
  }
  if (data.id && data.parentId) {
    const childCount = await db.category.count({ where: { parentId: data.id } });
    if (childCount > 0) return fail("This category has groups under it. Move them before making it a group.");
  }

  const baseSlug = slugify(data.slug || data.name);
  const slug = await findFreeSlug(baseSlug, async (candidate) => {
    const match = await db.category.findFirst({
      where: { slug: candidate, ...(data.id ? { id: { not: data.id } } : {}) },
      select: { id: true },
    });
    return match !== null;
  });

  const fields = {
    name: data.name,
    slug,
    description: data.description || null,
    icon: data.icon ?? null,
    accent: data.accent ?? null,
    parentId: data.parentId,
    isActive: data.isActive,
    isComingSoon: data.isComingSoon,
    sortOrder: data.sortOrder,
  };

  const saved = await db.$transaction(async (tx) => {
    const category = data.id
      ? await tx.category.update({ where: { id: data.id }, data: fields })
      : await tx.category.create({ data: fields });
    await writeAudit(
      {
        actorId: admin.id,
        action: data.id ? "category.update" : "category.create",
        entityType: "Category",
        entityId: category.id,
        summary: `${data.id ? "Updated" : "Added"} category ${fields.name}`,
      },
      tx,
    );
    return category;
  });

  updateTag(CATALOG_TAG);
  return ok({ id: saved.id });
}
