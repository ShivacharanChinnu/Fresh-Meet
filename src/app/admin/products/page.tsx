import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPaise } from "@/lib/money";
import { formatUnitSuffix, isUnit } from "@/lib/units";
import { PageHeader, TableShell } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductImage } from "@/components/shop/product-image";

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await db.product.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      imageUrl: true,
      unit: true,
      pricePaise: true,
      isActive: true,
      isFeatured: true,
      category: { select: { name: true, icon: true, accent: true, parent: { select: { name: true } } } },
    },
  });

  const rows = products.map((product) => {
    const unit = isUnit(product.unit) ? product.unit : "KG";
    return {
      id: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      group: product.category.name,
      species: product.category.parent?.name ?? product.category.name,
      icon: product.category.icon,
      accent: product.category.accent,
      priceLabel: `${formatPaise(product.pricePaise)} / ${formatUnitSuffix(unit)}`,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
    };
  });

  return (
    <>
      <PageHeader
        title="Products"
        description="Add cuts, change photos and descriptions, or hide items. To change prices only, use Prices."
        actions={
          <>
            <Link href="/admin/prices" className={buttonClasses({ variant: "outline", size: "sm" })}>
              Update prices
            </Link>
            <Link href="/admin/products/new" className={buttonClasses({ size: "sm" })}>
              <Plus className="h-4 w-4" aria-hidden /> New product
            </Link>
          </>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No products yet"
          description="Add your first cut, for example Mutton curry cut or Chicken drumsticks."
          action={
            <Link href="/admin/products/new" className={buttonClasses({ size: "lg" })}>
              <Plus className="h-5 w-5" aria-hidden /> Add a product
            </Link>
          }
        />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <Link
                  href={`/admin/products/${row.id}`}
                  className="flex gap-3 rounded-2xl border border-stone-200/70 bg-white p-3 shadow-card transition active:scale-[0.99]"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage
                      src={row.imageUrl}
                      alt=""
                      accent={row.accent}
                      icon={row.icon}
                      className="absolute inset-0"
                      sizes="64px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-ink">{row.name}</p>
                    <p className="truncate text-xs text-stone-500">
                      {row.species} · {row.group}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-black text-ink tabular-nums">{row.priceLabel}</span>
                      {!row.isActive && <Badge tone="neutral">Hidden</Badge>}
                      {row.isFeatured && <Badge tone="gold">Featured</Badge>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <TableShell>
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50 text-xs font-bold tracking-wider text-stone-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Group</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rows.map((row) => (
                    <tr key={row.id} className="transition hover:bg-brand-50/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                            <ProductImage src={row.imageUrl} alt="" accent={row.accent} icon={row.icon} className="absolute inset-0" sizes="48px" />
                          </div>
                          <span className="font-bold text-ink">{row.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {row.species} · {row.group}
                      </td>
                      <td className="px-4 py-3 font-bold text-ink tabular-nums">{row.priceLabel}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <Badge tone={row.isActive ? "success" : "neutral"} dot>
                            {row.isActive ? "On sale" : "Hidden"}
                          </Badge>
                          {row.isFeatured && <Badge tone="gold">Featured</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/products/${row.id}`} className="font-bold text-brand-700 hover:text-brand-800">
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableShell>
          </div>
        </>
      )}
    </>
  );
}
