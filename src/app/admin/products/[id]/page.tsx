import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { isUnit } from "@/lib/units";
import { loadProductGroups } from "@/lib/admin-queries";
import { PageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import type { ProductFormValues } from "@/lib/product-defaults";

export const metadata: Metadata = {
  title: "Edit product",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const [product, groups] = await Promise.all([
    db.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        servingHint: true,
        imageUrl: true,
        categoryId: true,
        unit: true,
        pricePaise: true,
        minQty: true,
        stepQty: true,
        maxQty: true,
        tags: true,
        isFeatured: true,
        isActive: true,
        sortOrder: true,
      },
    }),
    loadProductGroups(),
  ]);
  if (!product) notFound();

  const initial: ProductFormValues = {
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    servingHint: product.servingHint ?? "",
    imageUrl: product.imageUrl ?? "",
    categoryId: product.categoryId,
    unit: isUnit(product.unit) ? product.unit : "KG",
    priceRupees: (product.pricePaise / 100).toString(),
    minQty: String(product.minQty),
    stepQty: String(product.stepQty),
    maxQty: String(product.maxQty),
    tags: product.tags,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    sortOrder: String(product.sortOrder),
  };

  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All products
      </Link>
      <PageHeader title={product.name} description="Changes appear in the store within moments." />
      <ProductForm id={product.id} groups={groups} initial={initial} />
    </>
  );
}
