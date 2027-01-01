import { unstable_cache } from "next/cache";
import { db } from "./db";
import { CATALOG_TAG, INVENTORY_TAG } from "./config";
import { isUnit, type Unit } from "./units";

// Plain, serialisable shapes only: this data is stored in Next's data cache.

export type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  servingHint: string | null;
  imageUrl: string | null;
  unit: Unit;
  pricePaise: number;
  minQty: number;
  stepQty: number;
  maxQty: number;
  tags: string[];
  isFeatured: boolean;
  sortOrder: number;
  priceUpdatedAt: string;
  groupId: string;
  groupName: string;
  groupSlug: string;
  speciesId: string;
  speciesName: string;
  speciesSlug: string;
  speciesAccent: string | null;
  speciesIcon: string | null;
};

export type GroupNode = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  productCount: number;
};

export type SpeciesNode = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  accent: string | null;
  isComingSoon: boolean;
  productCount: number;
  groups: GroupNode[];
};

export type Catalog = {
  species: SpeciesNode[];
  products: CatalogProduct[];
};

export type ProductStock = {
  available: boolean;
  unlimited: boolean;
  stockQty: number | null;
  storeCount: number;
};

export type AreaAvailability = {
  serviceable: boolean;
  etaMinutes: number | null;
  storeNames: string[];
  byProduct: Record<string, ProductStock>;
};

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
}

async function loadCatalog(): Promise<Catalog> {
  const [categories, products] = await Promise.all([
    db.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        icon: true,
        imageUrl: true,
        accent: true,
        parentId: true,
        isComingSoon: true,
      },
    }),
    db.product.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        servingHint: true,
        imageUrl: true,
        unit: true,
        pricePaise: true,
        minQty: true,
        stepQty: true,
        maxQty: true,
        tags: true,
        isFeatured: true,
        sortOrder: true,
        priceUpdatedAt: true,
        categoryId: true,
      },
    }),
  ]);

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const speciesCategories = categories.filter((category) => category.parentId === null);
  const productCountByCategory = new Map<string, number>();
  const catalogProducts: CatalogProduct[] = [];

  for (const product of products) {
    const group = categoryById.get(product.categoryId);
    const species = group?.parentId ? categoryById.get(group.parentId) : undefined;
    if (!group || !species) continue;

    productCountByCategory.set(group.id, (productCountByCategory.get(group.id) ?? 0) + 1);
    productCountByCategory.set(species.id, (productCountByCategory.get(species.id) ?? 0) + 1);
    catalogProducts.push({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      servingHint: product.servingHint,
      imageUrl: product.imageUrl,
      unit: isUnit(product.unit) ? product.unit : "KG",
      pricePaise: product.pricePaise,
      minQty: product.minQty,
      stepQty: product.stepQty,
      maxQty: product.maxQty,
      tags: parseTags(product.tags),
      isFeatured: product.isFeatured,
      sortOrder: product.sortOrder,
      priceUpdatedAt: product.priceUpdatedAt.toISOString(),
      groupId: group.id,
      groupName: group.name,
      groupSlug: group.slug,
      speciesId: species.id,
      speciesName: species.name,
      speciesSlug: species.slug,
      speciesAccent: species.accent,
      speciesIcon: species.icon,
    });
  }

  const species: SpeciesNode[] = speciesCategories.map((speciesCategory) => {
    const groups: GroupNode[] = categories
      .filter((category) => category.parentId === speciesCategory.id)
      .map((group) => ({
        id: group.id,
        name: group.name,
        slug: group.slug,
        imageUrl: group.imageUrl,
        productCount: productCountByCategory.get(group.id) ?? 0,
      }))
      .filter((group) => group.productCount > 0);

    return {
      id: speciesCategory.id,
      name: speciesCategory.name,
      slug: speciesCategory.slug,
      description: speciesCategory.description,
      icon: speciesCategory.icon,
      imageUrl: speciesCategory.imageUrl,
      accent: speciesCategory.accent,
      isComingSoon: speciesCategory.isComingSoon,
      productCount: productCountByCategory.get(speciesCategory.id) ?? 0,
      groups,
    };
  });

  return { species, products: catalogProducts };
}

// Catalog changes are rare and happen in the admin, so they are cached and invalidated by tag.
export const getCatalog = unstable_cache(loadCatalog, ["catalog:v2"], {
  tags: [CATALOG_TAG],
  revalidate: 300,
});

async function loadAreaAvailability(pincode: string): Promise<AreaAvailability> {
  const areas = await db.serviceArea.findMany({
    where: { pincode, isActive: true, store: { isActive: true, isAcceptingOrders: true } },
    select: {
      extraMinutes: true,
      store: { select: { id: true, name: true, prepMinutes: true, travelMinutes: true } },
    },
  });

  if (areas.length === 0) {
    return { serviceable: false, etaMinutes: null, storeNames: [], byProduct: {} };
  }

  const etaMinutes = Math.min(
    ...areas.map((area) => area.store.prepMinutes + area.store.travelMinutes + area.extraMinutes),
  );
  const rows = await db.storeProduct.findMany({
    where: { storeId: { in: areas.map((area) => area.store.id) }, isAvailable: true },
    select: { productId: true, stockQty: true },
  });

  const totals = new Map<string, { unlimited: boolean; stock: number; storeCount: number }>();
  for (const row of rows) {
    const entry = totals.get(row.productId) ?? { unlimited: false, stock: 0, storeCount: 0 };
    entry.storeCount += 1;
    if (row.stockQty === null) entry.unlimited = true;
    else entry.stock += row.stockQty;
    totals.set(row.productId, entry);
  }

  const byProduct: Record<string, ProductStock> = {};
  for (const [productId, entry] of totals) {
    const available = entry.unlimited || entry.stock > 0;
    byProduct[productId] = {
      available,
      unlimited: entry.unlimited,
      stockQty: entry.unlimited ? null : entry.stock,
      storeCount: entry.storeCount,
    };
  }

  return {
    serviceable: true,
    etaMinutes,
    storeNames: [...new Set(areas.map((area) => area.store.name))],
    byProduct,
  };
}

// Availability depends on the pincode and on live stock, so the TTL is short and orders invalidate it.
export const getAreaAvailability = unstable_cache(loadAreaAvailability, ["area-availability:v1"], {
  tags: [INVENTORY_TAG],
  revalidate: 60,
});
