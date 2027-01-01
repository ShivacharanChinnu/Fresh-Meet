import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, PackageSearch } from "lucide-react";
import { getAreaAvailability, getCatalog, type CatalogProduct } from "@/lib/catalog";
import { getDeliveryPincode } from "@/lib/request";
import { intParam, firstParam, PAGE_SIZE, sortParam, type SearchParamsInput, type SortOption } from "@/lib/search-params";
import { ProductCard, availabilityOf } from "@/components/shop/product-card";
import { GroupChips } from "@/components/shop/group-chips";
import { SortSelect } from "@/components/shop/sort-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { ComingSoonNote } from "@/components/shop/species-tile";
import { DEFAULT_SPECIES_ICON, SPECIES_ICONS } from "@/components/ui/icons";
import { accentOf } from "@/lib/accent";

type Params = Promise<{ species: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { species } = await params;
  const catalog = await getCatalog();
  const match = catalog.species.find((item) => item.slug === species);
  if (!match) return { title: "Not found" };
  return {
    title: `${match.name} cuts`,
    description: match.description ?? `Fresh ${match.name.toLowerCase()} cuts, delivered to your home.`,
  };
}

export default async function SpeciesPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParamsInput> }) {
  const { species: speciesSlug } = await params;
  const query = await searchParams;
  const [catalog, pincode] = await Promise.all([getCatalog(), getDeliveryPincode()]);

  const species = catalog.species.find((item) => item.slug === speciesSlug);
  if (!species) notFound();

  const groupSlug = firstParam(query.group) ?? null;
  const activeGroup = species.groups.find((group) => group.slug === groupSlug) ?? null;
  const sort: SortOption = sortParam(query.sort);
  const page = intParam(query.page, 1, 500);

  let products: CatalogProduct[] = catalog.products.filter(
    (product) => product.speciesId === species.id && (!activeGroup || product.groupId === activeGroup.id),
  );
  products = sortProducts(products, sort);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = products.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const availability = pincode ? await getAreaAvailability(pincode) : null;
  const pincodeSet = Boolean(pincode);
  const serviceable = availability?.serviceable ?? false;
  const accent = accentOf(species.accent);
  const Icon = (species.icon && SPECIES_ICONS[species.icon]) || DEFAULT_SPECIES_ICON;
  const basePath = `/shop/${species.slug}`;

  return (
    <div className="pb-4">
      <header className="relative isolate h-60 overflow-hidden bg-stone-800 sm:h-72 lg:mx-auto lg:mt-6 lg:h-80 lg:max-w-7xl lg:rounded-3xl">
        {species.imageUrl ? (
          <Image src={species.imageUrl} alt="" fill priority sizes="100vw" className="object-cover" />
        ) : (
          <div className={`absolute inset-0 grid place-items-center bg-gradient-to-br ${accent.gradient}`}>
            <Icon className="h-1/4 w-1/4 text-white/70" aria-hidden />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" aria-hidden />
        <Link
          href="/shop"
          aria-label="Back to all meat"
          className="absolute top-4 left-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-ink shadow-lift backdrop-blur transition active:scale-95"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </Link>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-5 text-white sm:px-6 lg:px-8">
          <p className="text-sm font-bold tracking-wide text-white/85 uppercase">{species.productCount} cuts</p>
          <h1 className="text-4xl font-black tracking-tight drop-shadow sm:text-5xl">{species.name}</h1>
          {species.description && <p className="mt-1 max-w-xl text-base text-white/90">{species.description}</p>}
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {species.isComingSoon ? (
          <div className="mt-10">
            <EmptyState
              icon={<PackageSearch className="h-8 w-8" aria-hidden />}
              title={`${species.name} is coming soon`}
              description="We are getting this ready. Meanwhile, you can order our fresh meat."
              action={
                <Link href="/shop" className="inline-flex h-14 items-center rounded-2xl bg-ink px-6 text-lg font-black text-white">
                  See meat
                </Link>
              }
            />
            <ComingSoonNote />
          </div>
        ) : (
          <>
            <div className="mt-6">
              <GroupChips
                basePath={basePath}
                groups={species.groups}
                activeSlug={activeGroup?.slug ?? null}
                query={{ sort: sort === "popular" ? undefined : sort }}
                icon={species.icon}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-base font-semibold text-stone-600">
                <span className="font-black text-ink tabular-nums">{products.length}</span> {products.length === 1 ? "cut" : "cuts"}
                {pincodeSet && (
                  <span className={serviceable ? "ml-2 text-emerald-700" : "ml-2 text-red-600"}>
                    {serviceable ? "· Available for you" : "· Not in your area"}
                  </span>
                )}
              </p>
              <form method="get" action={basePath}>
                {activeGroup && <input type="hidden" name="group" value={activeGroup.slug} />}
                <SortSelect value={sort} />
                <noscript>
                  <button type="submit" className="h-11 rounded-2xl bg-ink px-4 text-sm font-bold text-white">
                    Apply
                  </button>
                </noscript>
              </form>
            </div>

            {pageItems.length === 0 ? (
              <div className="mt-10">
                <EmptyState
                  title="No cuts here yet"
                  description="Try another cut type, or see all of this meat."
                  action={
                    <Link href={basePath} className="inline-flex h-14 items-center rounded-2xl bg-ink px-6 text-lg font-black text-white">
                      See all {species.name}
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 pb-6 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                {pageItems.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={currentPage === 1 && index < 2}
                    availability={availabilityOf(product, availability?.byProduct[product.id], pincodeSet, serviceable)}
                  />
                ))}
              </div>
            )}

            <Pagination
              basePath={basePath}
              query={{ group: activeGroup?.slug, sort: sort === "popular" ? undefined : sort }}
              page={currentPage}
              totalPages={totalPages}
            />
          </>
        )}
      </div>
    </div>
  );
}

function sortProducts(products: CatalogProduct[], sort: SortOption): CatalogProduct[] {
  const copy = [...products];
  switch (sort) {
    case "price-asc":
      return copy.sort((a, b) => a.pricePaise - b.pricePaise);
    case "price-desc":
      return copy.sort((a, b) => b.pricePaise - a.pricePaise);
    case "name":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return copy.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder);
  }
}
