import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/admin-ui";
import { CategoryForm, type CategoryFormValues } from "@/components/admin/category-form";

export const metadata: Metadata = {
  title: "Edit category",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const [category, species] = await Promise.all([
    db.category.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        icon: true,
        accent: true,
        parentId: true,
        isActive: true,
        isComingSoon: true,
        sortOrder: true,
      },
    }),
    db.category.findMany({
      where: { parentId: null, NOT: { id } },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  if (!category) notFound();

  const initial: CategoryFormValues = {
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    parentId: category.parentId ?? "",
    icon: category.icon ?? "",
    accent: category.accent ?? "",
    sortOrder: String(category.sortOrder),
    isActive: category.isActive,
    isComingSoon: category.isComingSoon,
  };

  return (
    <>
      <Link href="/admin/categories" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All categories
      </Link>
      <PageHeader title={category.name} description="Hiding a category hides everything inside it." />
      <CategoryForm id={category.id} initial={initial} species={species} />
    </>
  );
}
