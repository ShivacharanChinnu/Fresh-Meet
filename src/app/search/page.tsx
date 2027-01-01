import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Search as SearchIcon } from "lucide-react";
import { getAreaAvailability, getCatalog, type CatalogProduct } from "@/lib/catalog";
import { getDeliveryPincode } from "@/lib/request";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { SearchForm } from "@/components/layout/search-form";
import { ProductCard, availabilityOf } from "@/components/shop/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Search",
  description: "Search fresh mutton, goat, chicken and more.",
};

const SUGGESTIONS = ["Mutton curry", "Chicken", "Keema", "Chops", "Liver", "Eggs"];

// Shoppers use everyday words. Each synonym adds another way to find the same cut.
const SYNONYMS: Record<string, string[]> = {
  mutton: ["goat", "sheep"],
  maans: ["goat", "mutton", "meat"],
  bakra: ["goat"],
  murgi: ["chicken"],
  kheema: ["keema", "mince"],
  keema: ["mince"],
};

// Every word must match somewhere. Matches in the product name rank higher than matches elsewhere.
function scoreProduct(product: CatalogProduct, terms: string[]): number {
  const name = product.name.toLowerCase();
  const haystack = `${product.name} ${product.groupName} ${product.speciesName} ${product.description ?? ""} ${product.tags.join(" ")}`.toLowerCase();
  let total = 0;
  for (const term of terms) {
    const options = [term, ...(SYNONYMS[term] ?? [])];
    if (options.some((option) => name.includes(option))) total += 2;
    else if (options.some((option) => haystack.includes(option))) total += 1;
    else return -1;
  }
  return total;
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const query = await searchParams;
  const q = (firstParam(query.q) ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const terms = q.toLowerCase().split(" ").filter(Boolean).slice(0, 6);

  const [catalog, pincode] = await Promise.all([getCatalog(), getDeliveryPincode()]);
  const availability = pincode ? await getAreaAvailability(pincode) : null;
  const pincodeSet = Boolean(pincode);
  const serviceable = availability?.serviceable ?? false;

  const results =
    terms.length === 0
      ? []
      : catalog.products
          .map((product) => ({ product, score: scoreProduct(product, terms) }))
          .filter((entry) => entry.score >= 0)
          .sort((a, b) => b.score - a.score || a.product.sortOrder - b.product.sortOrder)
          .slice(0, 48)
          .map((entry) => entry.product);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 pb-10 sm:px-6 lg:px-8">
      <Link href="/shop" className="inline-flex h-11 items-center gap-1.5 rounded-xl pr-3 font-bold text-stone-600 hover:text-ink lg:hidden">
        <ChevronLeft className="h-5 w-5" aria-hidden /> Back
      </Link>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-ink sm:text-4xl">Search</h1>
      <SearchForm key={q} defaultValue={q} autoFocus={!q} size="lg" className="mt-5 lg:max-w-2xl" />

      {!q ? (
        <section className="mt-8" aria-labelledby="popular-heading">
          <h2 id="popular-heading" className="text-base font-bold text-stone-700">
            Popular searches
          </h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {SUGGESTIONS.map((suggestion) => (
              <Link
                key={suggestion}
                href={`/search?q=${encodeURIComponent(suggestion)}`}
                className="inline-flex h-12 items-center rounded-2xl bg-white px-5 text-base font-bold text-ink ring-1 ring-stone-200 transition hover:ring-brand-300 active:scale-95"
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </section>
      ) : results.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<SearchIcon className="h-8 w-8" aria-hidden />}
            title={`Nothing found for “${q}”`}
            description="Try a simpler word, like mutton, chicken or keema."
            action={
              <Link href="/shop" className={buttonClasses({ size: "lg" })}>
                See all meat
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <p className="mt-6 text-base font-semibold text-stone-600">
            <span className="font-black text-ink tabular-nums">{results.length}</span> {results.length === 1 ? "cut" : "cuts"} for “{q}”
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 pb-6 sm:gap-5 lg:grid-cols-4">
            {results.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 2}
                availability={availabilityOf(product, availability?.byProduct[product.id], pincodeSet, serviceable)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
