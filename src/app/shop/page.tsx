import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Search } from "lucide-react";
import { SpeciesTile, ComingSoonNote } from "@/components/shop/species-tile";
import { SearchForm } from "@/components/layout/search-form";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse fresh goat, mutton and chicken cuts.",
};

export default async function ShopPage() {
  const catalog = await getCatalog();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 pb-10 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex h-11 items-center gap-1.5 rounded-xl pr-3 text-base font-bold text-stone-600 hover:text-ink lg:hidden">
        <ChevronLeft className="h-5 w-5" aria-hidden /> Home
      </Link>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-ink sm:text-4xl">What would you like?</h1>
      <p className="mt-1 text-base text-stone-600">Tap a photo to see the cuts.</p>

      <SearchForm className="mt-5 lg:max-w-xl" size="lg" />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {catalog.species.map((species, index) => (
          <SpeciesTile key={species.id} species={species} wide={index === 0} priority={index < 2} />
        ))}
      </div>
      <ComingSoonNote />

      <div className="mt-10 flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Search className="h-6 w-6" aria-hidden />
        </span>
        <p className="text-base text-stone-700">
          Not sure what to buy? Type a word like <strong>keema</strong> or <strong>chops</strong> in the search box.
        </p>
      </div>
    </div>
  );
}
