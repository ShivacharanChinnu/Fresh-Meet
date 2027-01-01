import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { BRAND } from "@/lib/config";
import { getAreaAvailability, getCatalog } from "@/lib/catalog";
import { getDeliveryPincode } from "@/lib/request";
import { ProductCard, availabilityOf } from "@/components/shop/product-card";
import { SpeciesTile, ComingSoonNote } from "@/components/shop/species-tile";
import { Hero } from "@/components/home/hero";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: `${BRAND.name} · ${BRAND.tagline}`,
  description: BRAND.description,
};

export default async function HomePage() {
  const [catalog, pincode] = await Promise.all([getCatalog(), getDeliveryPincode()]);
  const availability = pincode ? await getAreaAvailability(pincode) : null;
  const serviceable = availability?.serviceable ?? false;
  const pincodeSet = Boolean(pincode);
  const featured = catalog.products.filter((product) => product.isFeatured);

  return (
    <>
      <Hero pincode={pincode} etaMinutes={availability?.etaMinutes ?? null} serviceable={serviceable} />

      <section className="mx-auto mt-8 max-w-7xl px-4 sm:mt-12 sm:px-6 lg:px-8" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
          What would you like today?
        </h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {catalog.species.map((species, index) => (
            <SpeciesTile key={species.id} species={species} wide={index === 0} />
          ))}
        </div>
        <ComingSoonNote />
      </section>

      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="popular-heading">
        <div className="flex items-end justify-between gap-3">
          <SectionHeading title="Popular cuts" />
          <Link href="/shop" className="mb-1 inline-flex shrink-0 items-center gap-1 text-base font-black text-brand-700 hover:text-brand-800">
            See all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 xl:grid-cols-4">
          {featured.slice(0, 8).map((product, index) => (
            <div key={product.id} className="w-[60%] shrink-0 snap-start sm:w-auto">
              <ProductCard
                product={product}
                priority={index < 2}
                availability={availabilityOf(product, availability?.byProduct[product.id], pincodeSet, serviceable)}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <a
          href={`tel:${BRAND.supportPhone.replace(/\s/g, "")}`}
          className="group flex items-center gap-4 rounded-3xl bg-gradient-to-r from-emerald-600 to-emerald-800 p-5 text-white shadow-lift transition active:scale-[0.99] sm:p-7"
        >
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30">
            <Phone className="h-8 w-8" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-black sm:text-2xl">Need help? Call us</span>
            <span className="mt-1 block text-base text-emerald-50">We are happy to help with any order.</span>
          </span>
          <ArrowRight className="hidden h-6 w-6 shrink-0 transition group-hover:translate-x-1 sm:block" aria-hidden />
        </a>
      </section>
    </>
  );
}
