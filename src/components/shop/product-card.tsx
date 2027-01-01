import Link from "next/link";
import { CircleSlash } from "lucide-react";
import { formatPaise } from "@/lib/money";
import { formatUnitSuffix, isUnit } from "@/lib/units";
import type { CatalogProduct, ProductStock } from "@/lib/catalog";
import { AddToCartButton } from "./add-to-cart-button";
import { ProductImage } from "./product-image";

export type AvailabilityState = "unknown" | "available" | "low" | "out" | "not-serviceable";

export function availabilityOf(
  product: CatalogProduct,
  stock: ProductStock | undefined,
  pincodeSet: boolean,
  serviceable: boolean,
): AvailabilityState {
  if (!pincodeSet) return "unknown";
  if (!serviceable) return "not-serviceable";
  if (!stock || !stock.available) return "out";
  if (stock.stockQty !== null && stock.stockQty <= product.stepQty * 3) return "low";
  return "available";
}

const PROMO: Record<string, { label: string; className: string }> = {
  bestseller: { label: "Bestseller", className: "bg-amber-300 text-amber-950" },
  premium: { label: "Premium", className: "bg-sky-200 text-sky-950" },
  special: { label: "Special", className: "bg-brand-100 text-brand-800" },
  combo: { label: "Combo deal", className: "bg-emerald-200 text-emerald-950" },
};

// A mobile-first tile: big photo, a clear name, a big price and one obvious "Add" button.
export function ProductCard({
  product,
  availability,
  priority = false,
}: {
  product: CatalogProduct;
  availability: AvailabilityState;
  priority?: boolean;
}) {
  const unavailable = availability === "out" || availability === "not-serviceable";
  const tag = product.tags.map((value) => PROMO[value]).find(Boolean);
  const unit = isUnit(product.unit) ? product.unit : "KG";

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-stone-200/70 transition duration-300 active:scale-[0.99] md:hover:-translate-y-0.5 md:hover:shadow-lift">
      <Link href={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={`See ${product.name}`}>
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          accent={product.speciesAccent}
          icon={product.speciesIcon}
          className="absolute inset-0"
          priority={priority}
          sizes="(max-width: 640px) 60vw, (max-width: 1024px) 33vw, 25vw"
        />
        {tag && (
          <span className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-black shadow ${tag.className}`}>
            {tag.label}
          </span>
        )}
        {availability === "low" && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-black text-white shadow">
            Few left
          </span>
        )}
        {unavailable && (
          <span className="absolute inset-0 grid place-items-center bg-white/75 backdrop-blur-[2px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-sm font-black text-white shadow-lift">
              <CircleSlash className="h-4 w-4" aria-hidden />
              {availability === "out" ? "Sold out here" : "Not in your area"}
            </span>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <Link href={`/product/${product.slug}`} className="line-clamp-2 text-base leading-snug font-bold text-ink transition hover:text-brand-700">
          {product.name}
        </Link>
        {product.servingHint && <p className="mt-1 line-clamp-1 text-sm text-stone-500">{product.servingHint}</p>}

        <div className="mt-auto pt-3">
          <p className="min-w-0">
            <span className="block text-xl font-black text-ink tabular-nums">{formatPaise(product.pricePaise)}</span>
            <span className="block text-xs font-bold text-stone-500">per {formatUnitSuffix(unit)}</span>
          </p>
          <AddToCartButton
            productId={product.id}
            name={product.name}
            min={product.minQty}
            step={product.stepQty}
            max={product.maxQty}
            unit={unit}
            disabled={unavailable}
            size="sm"
            className="mt-2.5 w-full justify-center"
          />
        </div>
      </div>
    </article>
  );
}
