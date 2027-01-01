import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { PageHeader } from "@/components/admin/admin-ui";
import { CategoryForm, type CategoryFormValues } from "@/components/admin/category-form";

export const metadata: Metadata = {
  title: "New category",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function NewCategoryPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  await requireAdmin();
  const query = await searchParams;
  const species = await db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });
  const requestedParent = firstParam(query.parent) ?? "";
  const initial: CategoryFormValues = {
    name: "",
    slug: "",
    description: "",
    parentId: species.some((item) => item.id === requestedParent) ? requestedParent : "",
    icon: "",
    accent: "",
    sortOrder: "0",
    isActive: true,
    isComingSoon: false,
  };

  return (
    <>
      <Link href="/admin/categories" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All categories
      </Link>
      <PageHeader title="New category" description="Create an animal or a cut group." />
      <CategoryForm initial={initial} species={species} />
    </>
  );
}
