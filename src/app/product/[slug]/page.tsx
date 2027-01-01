import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CircleCheck, CircleSlash, Clock, MapPin, Scissors, Truck } from "lucide-react";
import { getAreaAvailability, getCatalog } from "@/lib/catalog";
import { getDeliveryPincode } from "@/lib/request";
import { ProductImage } from "@/components/shop/product-image";
import { ProductCard, availabilityOf } from "@/components/shop/product-card";
import { ProductPurchase } from "@/components/shop/product-purchase";
import { Badge } from "@/components/ui/badge";
import { formatQuantity, isUnit, UNIT_META, type Unit } from "@/lib/units";
import { formatPaise } from "@/lib/money";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getCatalog();
  const product = catalog.products.find((item) => item.slug === slug);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.description ?? `${product.name}, fresh and cut to order.`,
    openGraph: product.imageUrl ? { images: [product.imageUrl] } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [catalog, pincode] = await Promise.all([getCatalog(), getDeliveryPincode()]);
  const product = catalog.products.find((item) => item.slug === slug);
  if (!product) notFound();

  const availability = pincode ? await getAreaAvailability(pincode) : null;
  const pincodeSet = Boolean(pincode);
  const serviceable = availability?.serviceable ?? false;
  const state = availabilityOf(product, availability?.byProduct[product.id], pincodeSet, serviceable);
  const stock = availability?.byProduct[product.id];
  const unit: Unit = isUnit(product.unit) ? product.unit : "KG";
  const unavailable = state === "out" || state === "not-serviceable";

  const related = catalog.products
    .filter((item) => item.id !== product.id && item.groupId === product.groupId)
    .concat(catalog.products.filter((item) => item.id !== product.id && item.groupId !== product.groupId && item.speciesId === product.speciesId))
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    image: product.imageUrl ?? undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (product.pricePaise / 100).toFixed(2),
      availability: unavailable ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };

  return (
    <div className="pb-48 md:pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div className="relative md:mx-auto md:mt-6 md:max-w-7xl md:px-8">
        <div className="relative aspect-[4/3] overflow-hidden bg-stone-200 md:aspect-[16/8] md:rounded-3xl lg:aspect-[16/7]">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            accent={product.speciesAccent}
            icon={product.speciesIcon}
            className="group absolute inset-0"
            priority
            sizes="100vw"
          />
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/40 to-transparent md:hidden" aria-hidden />
          <Link
            href={`/shop/${product.speciesSlug}`}
            aria-label="Back"
            className="absolute top-4 left-4 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-ink shadow-lift backdrop-blur transition active:scale-95"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 md:grid md:grid-cols-2 md:gap-12 lg:px-8">
        <div>
          <p className="text-sm font-bold tracking-wide text-stone-500 uppercase">
            {product.speciesName} · {product.groupName}
          </p>
          <h1 className="mt-1.5 text-3xl leading-tight font-black tracking-tight text-ink sm:text-4xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap gap-2">
            {product.tags.includes("bestseller") && <Badge tone="gold">Bestseller</Badge>}
            {product.tags.includes("premium") && <Badge tone="info">Premium</Badge>}
            {product.tags.includes("special") && <Badge tone="brand">Special</Badge>}
            {product.tags.includes("combo") && <Badge tone="success">Combo deal</Badge>}
          </div>

          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-4xl font-black tracking-tight text-ink tabular-nums">{formatPaise(product.pricePaise)}</span>
            <span className="text-lg font-bold text-stone-500">per {UNIT_META[unit].singular}</span>
          </div>
          {product.servingHint && <p className="mt-2 text-base font-semibold text-stone-700">{product.servingHint}</p>}
          {product.description && <p className="mt-4 text-base leading-7 text-stone-700">{product.description}</p>}

          <AvailabilityPanel
            state={state}
            pincode={pincode}
            etaMinutes={availability?.etaMinutes ?? null}
            stockQty={stock?.stockQty ?? null}
            stepQty={product.stepQty}
            unit={unit}
          />

          <ProductPurchase
            productId={product.id}
            name={product.name}
            unit={unit}
            pricePaise={product.pricePaise}
            min={product.minQty}
            step={product.stepQty}
            max={product.maxQty}
            disabled={unavailable}
          />

          <ul className="mt-8 grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            {[
              { icon: Scissors, text: "Want it cleaned or cut differently? Write it in the order notes." },
              { icon: Clock, text: "Choose when it arrives at checkout." },
              { icon: Truck, text: "Pay cash or UPI at the door. Free delivery above ₹600." },
            ].map((item) => (
              <li key={item.text} className="flex items-start gap-3 rounded-2xl bg-white p-4 text-base text-stone-700 ring-1 ring-stone-200/70">
                <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                {item.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-2xl font-black tracking-tight text-ink">
            You may also like
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                availability={availabilityOf(item, availability?.byProduct[item.id], pincodeSet, serviceable)}
              />
            ))}
          </div>
        </section>
        )}
    </div>
  );
}

function AvailabilityPanel({
  state,
  pincode,
  etaMinutes,
  stockQty,
  stepQty,
  unit,
}: {
  state: ReturnType<typeof availabilityOf>;
  pincode: string | null;
  etaMinutes: number | null;
  stockQty: number | null;
  stepQty: number;
  unit: Unit;
}) {
  const base = "mt-6 flex items-start gap-3 rounded-3xl p-4 ring-1";
  if (state === "unknown" || !pincode) {
    return (
      <div className={`${base} bg-white ring-stone-200`}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <MapPin className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="text-base font-black text-ink">Do we reach you?</p>
          <p className="text-base text-stone-600">Type your pincode at the top of the page to check.</p>
        </div>
      </div>
    );
  }
  if (state === "not-serviceable") {
    return (
      <div className={`${base} bg-red-50 ring-red-200`}>
        <CircleSlash className="mt-0.5 h-6 w-6 shrink-0 text-red-600" aria-hidden />
        <div className="text-red-900">
          <p className="text-base font-black">Not in your area yet</p>
          <p className="text-base">We do not deliver to {pincode} yet.</p>
        </div>
      </div>
    );
  }
  if (state === "out") {
    return (
      <div className={`${base} bg-stone-100 ring-stone-200`}>
        <CircleSlash className="mt-0.5 h-6 w-6 shrink-0 text-stone-600" aria-hidden />
        <div className="text-stone-800">
          <p className="text-base font-black">Sold out near you today</p>
          <p className="text-base">Please check again later, or try a similar cut.</p>
        </div>
      </div>
    );
  }
  return (
    <div className={`${base} bg-emerald-50 ring-emerald-200`}>
      <CircleCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" aria-hidden />
      <div className="text-emerald-900">
        <p className="text-base font-black">
          Yes, we deliver to {pincode}
          {etaMinutes ? ` · about ${etaMinutes} min` : ""}
        </p>
        <p className="text-base">
          {state === "low" && stockQty !== null
            ? `Only ${formatQuantity(stockQty, unit)} left today. Order soon!`
            : `You can order in steps of ${formatQuantity(stepQty, unit)}.`}
        </p>
      </div>
    </div>
  );
}
