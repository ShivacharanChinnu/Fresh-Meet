import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, TableShell } from "@/components/admin/admin-ui";

export const metadata: Metadata = {
  title: "Categories",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const categories = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      isActive: true,
      isComingSoon: true,
      sortOrder: true,
      _count: { select: { products: true, children: true } },
    },
  });

  const species = categories.filter((category) => category.parentId === null);
  const groupsBy = new Map<string, typeof categories>();
  for (const category of categories) {
    if (!category.parentId) continue;
    groupsBy.set(category.parentId, [...(groupsBy.get(category.parentId) ?? []), category]);
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Animals sit at the top (Goat, Sheep, Chicken). Groups inside them hold the cuts, such as Head & Brain or Chops."
        actions={
          <Link href="/admin/categories/new" className={buttonClasses({})}>
            <Plus className="h-4 w-4" aria-hidden /> New category
          </Link>
        }
      />

      <TableShell>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-stone-50 text-left text-xs font-bold tracking-wider text-stone-500 uppercase">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Edit</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {species.map((animal) => (
              <CategoryRows
                key={animal.id}
                category={animal}
                depth={0}
                groups={groupsBy.get(animal.id) ?? []}
              />
            ))}
          </tbody>
        </table>
      </TableShell>
      <p className="mt-4 text-xs text-stone-500">
        Hidden categories and groups are excluded from the storefront and from search.
      </p>
    </>
  );
}

type Row = {
  id: string;
  name: string;
  isActive: boolean;
  isComingSoon: boolean;
  _count: { products: number; children: number };
};

function CategoryRows({ category, depth, groups }: { category: Row; depth: number; groups: Row[] }) {
  return (
    <>
      <tr className="bg-white">
        <td className="px-4 py-3" style={{ paddingLeft: `${1 + depth * 1.5}rem` }}>
          <p className={depth === 0 ? "font-bold text-ink" : "font-medium text-stone-700"}>{category.name}</p>
          {depth === 0 && <p className="text-xs text-stone-500">{category._count.children} groups</p>}
        </td>
        <td className="px-4 py-3 tabular-nums text-stone-600">{category._count.products}</td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {category.isComingSoon ? (
              <Badge tone="gold">Coming soon</Badge>
            ) : category.isActive ? (
              <Badge tone="success" dot>Visible</Badge>
            ) : (
              <Badge tone="neutral">Hidden</Badge>
            )}
          </div>
        </td>
        <td className="px-4 py-3 text-right">
          <Link href={`/admin/categories/${category.id}`} className="font-semibold text-brand-700 hover:text-brand-800">
            Edit
          </Link>
        </td>
      </tr>
      {groups.map((group) => (
        <tr key={group.id} className="bg-stone-50/40">
          <td className="px-4 py-2.5" style={{ paddingLeft: `${1 + (depth + 1) * 1.5}rem` }}>
            <p className="text-stone-700">↳ {group.name}</p>
          </td>
          <td className="px-4 py-2.5 tabular-nums text-stone-600">{group._count.products}</td>
          <td className="px-4 py-2.5">
            {group.isActive ? <Badge tone="success">Visible</Badge> : <Badge tone="neutral">Hidden</Badge>}
          </td>
          <td className="px-4 py-2.5 text-right">
            <Link href={`/admin/categories/${group.id}`} className="font-semibold text-brand-700 hover:text-brand-800">
              Edit
            </Link>
          </td>
        </tr>
      ))}
    </>
  );
}
