import { PrismaClient, type Prisma } from "@prisma/client";

// Idempotent seed: safe to run repeatedly. Prices and stock are sample values, edit them in /admin.
const prisma = new PrismaClient();

const toPaise = (rupees: number): number => Math.round(rupees * 100);

const PHOTO = (file: string) => `/images/${file}`;

// Photos per animal, cut group and product. Cuts without a photo show a clean icon tile instead.
const categoryPhotos: Record<string, string> = {
  goat: PHOTO("goat-meat.jpg"),
  sheep: PHOTO("sheep.jpg"),
  chicken: PHOTO("whole-chicken.jpg"),
  milk: PHOTO("milk.jpg"),
  eggs: PHOTO("eggs.jpg"),
  "goat-curry-cut": PHOTO("goat-meat.jpg"),
  "goat-chops": PHOTO("goat-chops.jpg"),
  "goat-boneless": PHOTO("keema.jpg"),
  "sheep-curry-cut": PHOTO("mutton-curry.jpg"),
  "sheep-chops": PHOTO("goat-chops.jpg"),
  "sheep-boneless": PHOTO("keema.jpg"),
  "chicken-curry-cut": PHOTO("chicken-curry-cut.jpg"),
  "chicken-boneless": PHOTO("chicken-breast.jpg"),
  "chicken-legs-wings": PHOTO("chicken-drumsticks.jpg"),
};

const productPhotos: Record<string, string> = {
  "goat-curry-cut-bone-in": PHOTO("goat-meat.jpg"),
  "goat-boneless-meat": PHOTO("goat-meat.jpg"),
  "goat-mutton-chops": PHOTO("goat-chops.jpg"),
  "goat-keema": PHOTO("keema.jpg"),
  "goat-thigh-meat": PHOTO("goat-meat.jpg"),
  "mutton-curry-cut": PHOTO("mutton-curry.jpg"),
  "mutton-boneless": PHOTO("goat-meat.jpg"),
  "mutton-keema": PHOTO("keema.jpg"),
  "mutton-chops": PHOTO("goat-chops.jpg"),
  "chicken-curry-cut-skin-on": PHOTO("chicken-curry-cut.jpg"),
  "chicken-boneless-breast": PHOTO("chicken-breast.jpg"),
  "chicken-legs-thighs": PHOTO("chicken-drumsticks.jpg"),
  "chicken-wings": PHOTO("chicken-wings.jpg"),
  "whole-chicken-cleaned": PHOTO("whole-chicken.jpg"),
};


type SeedCategory = {
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  accent?: string;
  isComingSoon?: boolean;
  parent?: string;
  sortOrder: number;
};

const categories: SeedCategory[] = [
  { slug: "goat", name: "Goat", description: "Tender goat meat, cleaned and cut to order.", icon: "beef", accent: "amber", sortOrder: 1 },
  { slug: "sheep", name: "Sheep (Mutton)", description: "Fresh mutton from local sheep. Our most loved cut.", icon: "beef", accent: "rose", sortOrder: 2 },
  { slug: "chicken", name: "Chicken", description: "Farm-fresh chicken, skin-on or boneless.", icon: "drumstick", accent: "orange", sortOrder: 3 },
  { slug: "milk", name: "Milk", description: "Fresh farm milk delivered daily.", icon: "milk", accent: "sky", isComingSoon: true, sortOrder: 4 },
  { slug: "eggs", name: "Eggs", description: "Farm eggs by the tray.", icon: "egg", accent: "amber", isComingSoon: true, sortOrder: 5 },

  { slug: "goat-curry-cut", name: "Curry Cut", parent: "goat", sortOrder: 1 },
  { slug: "goat-chops", name: "Chops", parent: "goat", sortOrder: 2 },
  { slug: "goat-head-brain", name: "Head & Brain", parent: "goat", sortOrder: 3 },
  { slug: "goat-legs", name: "Legs & Thighs", parent: "goat", sortOrder: 4 },
  { slug: "goat-offal", name: "Liver & Trotters", parent: "goat", sortOrder: 5 },
  { slug: "goat-boneless", name: "Boneless & Keema", parent: "goat", sortOrder: 6 },

  { slug: "sheep-curry-cut", name: "Curry Cut", parent: "sheep", sortOrder: 1 },
  { slug: "sheep-chops", name: "Chops", parent: "sheep", sortOrder: 2 },
  { slug: "sheep-leg", name: "Leg & Raan", parent: "sheep", sortOrder: 3 },
  { slug: "sheep-boneless", name: "Boneless & Keema", parent: "sheep", sortOrder: 4 },
  { slug: "sheep-liver-brain", name: "Liver & Brain", parent: "sheep", sortOrder: 5 },

  { slug: "chicken-curry-cut", name: "Curry Cut", parent: "chicken", sortOrder: 1 },
  { slug: "chicken-boneless", name: "Boneless", parent: "chicken", sortOrder: 2 },
  { slug: "chicken-legs-wings", name: "Legs & Wings", parent: "chicken", sortOrder: 3 },
  { slug: "chicken-liver", name: "Liver & Gizzard", parent: "chicken", sortOrder: 4 },
];

type SeedProduct = {
  slug: string;
  name: string;
  group: string;
  unit: "KG" | "PIECE" | "PACK";
  price: number;
  min?: number;
  step?: number;
  max?: number;
  serving?: string;
  tags?: string;
  featured?: boolean;
  description?: string;
  stock?: number; // count units only; scaled units are unlimited in this seed
};

const scaled = { min: 250, step: 250, max: 5000 };
const counted = { min: 1, step: 1, max: 10 };

const products: SeedProduct[] = [
  { slug: "goat-curry-cut-bone-in", name: "Goat Curry Cut (Bone-in)", group: "goat-curry-cut", unit: "KG", price: 900, ...scaled, serving: "Serves 3 per kg", tags: "bestseller,fresh", featured: true, description: "Classic bone-in pieces, ideal for rich curries and biryani." },
  { slug: "goat-boneless-meat", name: "Goat Boneless Meat", group: "goat-boneless", unit: "KG", price: 1100, ...scaled, serving: "Serves 3 per kg", tags: "premium", description: "Lean, boneless goat meat for quick fries and kebabs." },
  { slug: "goat-mutton-chops", name: "Goat Chops", group: "goat-chops", unit: "KG", price: 1000, ...scaled, serving: "Serves 2 per kg", tags: "bestseller", featured: true, description: "Cut chops for grilling and pan roasting." },
  { slug: "goat-keema", name: "Goat Keema (Mince)", group: "goat-boneless", unit: "KG", price: 950, ...scaled, serving: "Serves 3 per kg", description: "Freshly minced goat, for kebabs, samosa and keema." },
  { slug: "goat-head-cleaned", name: "Goat Head (Cleaned)", group: "goat-head-brain", unit: "PIECE", price: 550, ...counted, max: 4, serving: "Serves 2 to 3 per head", tags: "special", featured: true, description: "Singed and cleaned. Ask for it halved or in pieces in the order notes.", stock: 6 },
  { slug: "goat-brain", name: "Goat Brain", group: "goat-head-brain", unit: "PIECE", price: 150, ...counted, serving: "Serves 1 per piece", tags: "special", description: "Fresh goat brain, cleaned and ready to cook.", stock: 12 },
  { slug: "goat-leg-piece", name: "Goat Leg Piece", group: "goat-legs", unit: "PIECE", price: 380, ...counted, max: 6, serving: "Serves 2 per piece", tags: "bestseller", description: "Whole leg portion, perfect for slow cooked dishes." },
  { slug: "goat-thigh-meat", name: "Goat Thigh Meat", group: "goat-legs", unit: "KG", price: 1000, ...scaled, serving: "Serves 3 per kg", description: "Meaty thigh pieces on the bone." },
  { slug: "goat-liver", name: "Goat Liver (Kaleji)", group: "goat-offal", unit: "KG", price: 650, ...scaled, description: "Fresh liver, cleaned and washed." },
  { slug: "goat-trotters-paya", name: "Goat Trotters (Paya)", group: "goat-offal", unit: "PACK", price: 420, ...counted, max: 5, serving: "Pack of 4 trotters", description: "Cleaned trotters for paya soup." },

  { slug: "mutton-curry-cut", name: "Mutton Curry Cut", group: "sheep-curry-cut", unit: "KG", price: 850, ...scaled, serving: "Serves 3 per kg", tags: "bestseller,fresh", featured: true, description: "Bone-in mutton pieces, the everyday favourite." },
  { slug: "mutton-boneless", name: "Mutton Boneless", group: "sheep-boneless", unit: "KG", price: 1050, ...scaled, serving: "Serves 3 per kg", tags: "premium", description: "Tender boneless mutton for biryani and kebabs." },
  { slug: "mutton-keema", name: "Mutton Keema", group: "sheep-boneless", unit: "KG", price: 900, ...scaled, serving: "Serves 3 per kg", tags: "bestseller", featured: true, description: "Fresh mutton mince, ground in store." },
  { slug: "mutton-chops", name: "Mutton Chops", group: "sheep-chops", unit: "KG", price: 950, ...scaled, serving: "Serves 2 per kg", description: "Rib and loin chops for the grill." },
  { slug: "mutton-raan", name: "Mutton Raan (Leg)", group: "sheep-leg", unit: "KG", price: 950, ...scaled, serving: "Serves 4 per kg", tags: "special", description: "Whole leg cut, the centrepiece for festive meals." },
  { slug: "mutton-liver", name: "Mutton Liver", group: "sheep-liver-brain", unit: "KG", price: 550, ...scaled, description: "Fresh mutton liver." },
  { slug: "mutton-brain", name: "Mutton Brain", group: "sheep-liver-brain", unit: "PIECE", price: 160, ...counted, serving: "Serves 1 per piece", description: "Fresh mutton brain, cleaned.", stock: 8 },

  { slug: "chicken-curry-cut-skin-on", name: "Chicken Curry Cut (Skin-on)", group: "chicken-curry-cut", unit: "KG", price: 230, ...scaled, serving: "Serves 3 per kg", tags: "bestseller,fresh", featured: true, description: "Freshly cut chicken, skin on, for everyday curries." },
  { slug: "chicken-boneless-breast", name: "Chicken Boneless Breast", group: "chicken-boneless", unit: "KG", price: 320, ...scaled, serving: "Serves 3 per kg", tags: "premium", description: "Lean boneless breast, ideal for grills and salads." },
  { slug: "chicken-legs-thighs", name: "Chicken Legs & Thighs", group: "chicken-legs-wings", unit: "KG", price: 240, ...scaled, serving: "Serves 3 per kg", description: "Juicy drumsticks and thighs." },
  { slug: "chicken-wings", name: "Chicken Wings", group: "chicken-legs-wings", unit: "KG", price: 230, ...scaled, description: "Tip-cut wings for starters and fries." },
  { slug: "chicken-liver", name: "Chicken Liver", group: "chicken-liver", unit: "KG", price: 120, ...scaled, description: "Fresh chicken liver, cleaned." },
  { slug: "whole-chicken-cleaned", name: "Whole Chicken (Cleaned)", group: "chicken-curry-cut", unit: "PIECE", price: 280, ...counted, max: 5, serving: "Approx. 1 kg per bird", tags: "combo", description: "One whole bird, cleaned and ready for roasting or curry." },
];

async function main() {
  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const parentId = category.parent ? categoryIds.get(category.parent) ?? null : null;
    const fields = {
      name: category.name,
      description: category.description ?? null,
      icon: category.icon ?? null,
      imageUrl: categoryPhotos[category.slug] ?? null,
      accent: category.accent ?? null,
      parentId,
      isComingSoon: category.isComingSoon ?? false,
      sortOrder: category.sortOrder,
    };
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      create: { slug: category.slug, ...fields },
      update: fields,
    });
    categoryIds.set(category.slug, row.id);
  }

  const productIds = new Map<string, string>();
  for (const [index, product] of products.entries()) {
    const categoryId = categoryIds.get(product.group);
    if (!categoryId) throw new Error(`Unknown group ${product.group}`);
    const fields = {
      name: product.name,
      description: product.description ?? null,
      servingHint: product.serving ?? null,
      imageUrl: productPhotos[product.slug] ?? null,
      unit: product.unit,
      pricePaise: toPaise(product.price),
      minQty: product.min ?? scaled.min,
      stepQty: product.step ?? scaled.step,
      maxQty: product.max ?? scaled.max,
      tags: product.tags ?? "",
      isFeatured: product.featured ?? false,
      isActive: true,
      sortOrder: index,
      categoryId,
    };
    const row = await prisma.product.upsert({
      where: { slug: product.slug },
      create: { slug: product.slug, ...fields },
      update: { ...fields, priceUpdatedAt: new Date() },
    });
    productIds.set(product.slug, row.id);
  }

  const store = await prisma.store.upsert({
    where: { slug: "main-store" },
    create: {
      slug: "main-store",
      name: "Taaza Maans · Main Store",
      phone: "+919000000000",
      addressLine: "Shop 1, Main Road",
      locality: "City Centre",
      city: "Your City",
      pincode: "560001",
      opensAt: "08:00",
      closesAt: "21:00",
      prepMinutes: 20,
      travelMinutes: 25,
      slotMinutes: 30,
      slotCapacity: 10,
      minOrderPaise: toPaise(300),
      deliveryFeePaise: toPaise(30),
      freeDeliveryAbovePaise: toPaise(600),
    },
    update: {},
  });

  const areas: Array<{ pincode: string; extraMinutes: number; deliveryFeePaise: number | null }> = [
    { pincode: "560001", extraMinutes: 0, deliveryFeePaise: null },
    { pincode: "560002", extraMinutes: 5, deliveryFeePaise: null },
    { pincode: "560003", extraMinutes: 10, deliveryFeePaise: null },
    { pincode: "560004", extraMinutes: 10, deliveryFeePaise: toPaise(40) },
  ];
  for (const area of areas) {
    await prisma.serviceArea.upsert({
      where: { storeId_pincode: { storeId: store.id, pincode: area.pincode } },
      create: { storeId: store.id, ...area, isActive: true },
      update: { extraMinutes: area.extraMinutes, deliveryFeePaise: area.deliveryFeePaise },
    });
  }

  for (const [slug, productId] of productIds) {
    const product = products.find((candidate) => candidate.slug === slug);
    const stockQty = product && product.unit !== "KG" && product.stock !== undefined ? product.stock : null;
    await prisma.storeProduct.upsert({
      where: { storeId_productId: { storeId: store.id, productId } },
      create: { storeId: store.id, productId, isAvailable: true, stockQty },
      update: { stockQty },
    });
  }

  const coupons: Prisma.CouponUncheckedCreateInput[] = [
    {
      code: "WELCOME10",
      title: "10% off your order (max ₹100)",
      kind: "PERCENT",
      value: 10,
      maxDiscountPaise: toPaise(100),
      minOrderPaise: toPaise(400),
      isActive: true,
    },
    {
      code: "FLAT50",
      title: "₹50 off orders above ₹500",
      kind: "FLAT",
      value: toPaise(50),
      minOrderPaise: toPaise(500),
      isActive: true,
    },
  ];
  for (const coupon of coupons) {
    await prisma.coupon.upsert({ where: { code: coupon.code }, create: coupon, update: {} });
  }

  const settings: Array<[string, string]> = [
    ["announcement", "Free delivery on orders above ₹600 · Cash or UPI on delivery"],
    ["ordering_enabled", "true"],
    ["upi_id", ""],
  ];
  for (const [key, value] of settings) {
    await prisma.setting.upsert({ where: { key }, create: { key, value }, update: {} });
  }

  const adminPhone = process.env.ADMIN_PHONE ?? "+919999999999";
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  await prisma.user.upsert({
    where: { phone: adminPhone },
    create: { phone: adminPhone, name: "Store Admin", email: adminEmail, role: "ADMIN" },
    update: { role: "ADMIN", isActive: true, ...(adminEmail ? { email: adminEmail } : {}) },
  });

  console.info(
    `Seeded ${categories.length} categories, ${products.length} products, 1 store, ${areas.length} delivery pincodes. Admin: ${adminPhone}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
