import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/admin-ui";
import { PriceEditor, type PriceRow } from "@/components/admin/price-editor";

export const metadata: Metadata = {
  title: "Prices",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPricesPage() {
  await requireAdmin();
  const products = await db.product.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      unit: true,
      pricePaise: true,
      isActive: true,
      category: { select: { name: true, sortOrder: true, parent: { select: { name: true, sortOrder: true } } } },
    },
  });

  const rows: PriceRow[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    unit: product.unit,
    groupName: product.category.name,
    speciesName: product.category.parent?.name ?? product.category.name,
    priceRupees: product.pricePaise / 100,
    isActive: product.isActive,
  }));

  return (
    <>
      <PageHeader
        title="Prices"
        description="Update today's rates in one place. Changes go live straight away and every change is logged."
      />
      <PriceEditor rows={rows} />
    </>
  );
}
