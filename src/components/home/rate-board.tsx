import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { isSameBusinessDay } from "@/lib/time";
import { isUnit } from "@/lib/units";
import { formatPaise } from "@/lib/money";
import type { CatalogProduct } from "@/lib/catalog";
import { ProductImage } from "@/components/shop/product-image";
import { Badge } from "@/components/ui/badge";

// Today's rates as a simple list: a photo, the cut's name, and a big price. Easy to scan at a glance.
export function RateBoard({ products, now }: { products: CatalogProduct[]; now: Date }) {
  if (products.length === 0) return null;

  return (
    <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-stone-200/70">
      {products.map((product) => {
        const updatedToday = isSameBusinessDay(new Date(product.priceUpdatedAt), now);
        const unit = isUnit(product.unit) ? product.unit : "KG";
        const unitLabel = unit === "KG" ? "kg" : unit === "LITRE" ? "litre" : unit === "PIECE" ? "piece" : unit.toLowerCase();
        return (
          <li key={product.id}>
            <Link href={`/product/${product.slug}`} className="flex items-center gap-3 p-3 transition active:bg-brand-50 hover:bg-stone-50 sm:p-4">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
                <ProductImage src={product.imageUrl} alt="" accent={product.speciesAccent} icon={product.speciesIcon} className="absolute inset-0" sizes="64px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-bold text-ink">{product.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-500">
                  {product.speciesName}
                  {updatedToday && <Badge tone="success">New rate today</Badge>}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-lg font-black text-ink tabular-nums">{formatPaise(product.pricePaise)}</span>
                <span className="block text-xs font-semibold text-stone-500">per {unitLabel}</span>
              </span>
              <ChevronRight className="hidden h-5 w-5 shrink-0 text-stone-300 sm:block" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
