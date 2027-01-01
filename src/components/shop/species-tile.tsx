import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { clsx } from "clsx";
import type { SpeciesNode } from "@/lib/catalog";
import { accentOf } from "@/lib/accent";
import { DEFAULT_SPECIES_ICON, SPECIES_ICONS } from "@/components/ui/icons";

// A big photo tile. Grown-ups and first-time phone users can tap it without reading anything.
export function SpeciesTile({ species, wide = false, priority = false }: { species: SpeciesNode; wide?: boolean; priority?: boolean }) {
  const accent = accentOf(species.accent);
  const Icon = (species.icon && SPECIES_ICONS[species.icon]) || DEFAULT_SPECIES_ICON;
  const soon = species.isComingSoon;

  const content = (
    <>
      {species.imageUrl ? (
        <Image
          src={species.imageUrl}
          alt=""
          fill
          priority={priority}
          sizes={wide ? "100vw" : "(max-width: 768px) 50vw, 25vw"}
          className={clsx("object-cover transition duration-700 ease-out", !soon && "group-hover:scale-105", soon && "grayscale")}
        />
      ) : (
        <div className={clsx("absolute inset-0 grid place-items-center bg-gradient-to-br", accent.gradient)}>
          <Icon className="h-1/3 w-1/3 text-white/80" aria-hidden />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/5" aria-hidden />

      {soon && (
        <span className="absolute top-3 left-3 rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-amber-950 shadow">
          Coming soon
        </span>
      )}

      <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
        <h3 className={clsx("font-black leading-tight tracking-tight drop-shadow", wide ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl")}>
          {species.name}
        </h3>
        <div className="mt-2 flex items-center justify-between gap-2">
          {!soon ? (
            <>
              <span className="text-sm font-semibold text-white/90">{species.productCount} cuts</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-black text-ink shadow">
                Shop <ChevronRight className="h-4 w-4" aria-hidden />
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-white/90">We are getting this ready</span>
          )}
        </div>
      </div>
    </>
  );

  const shape = clsx(
    "group relative isolate block overflow-hidden rounded-3xl bg-stone-800 shadow-card",
    wide ? "col-span-2 aspect-[16/9] sm:aspect-[21/8]" : "aspect-[4/5] sm:aspect-[4/5]",
  );

  if (soon) {
    return (
      <div className={clsx(shape, "cursor-default opacity-90")} aria-label={`${species.name}, coming soon`}>
        {content}
      </div>
    );
  }

  return (
    <Link href={`/shop/${species.slug}`} className={clsx(shape, "transition duration-300 active:scale-[0.98] hover:shadow-lift")}>
      {content}
    </Link>
  );
}

export function ComingSoonNote() {
  return (
    <p className="mt-4 text-sm text-stone-500">Milk and eggs are coming soon. We will tell you when they are ready.</p>
  );
}
