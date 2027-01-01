import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { emptyProductValues } from "@/lib/product-defaults";
import { loadProductGroups } from "@/lib/admin-queries";

export const metadata: Metadata = {
  title: "New product",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminProductNewPage() {
  await requireAdmin();
  const groups = await loadProductGroups();

  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All products
      </Link>
      <PageHeader title="New product" description="Add a cut customers can order." />
      <ProductForm groups={groups} initial={emptyProductValues(groups)} />
    </>
  );
}
