import Image from "next/image";
import Link from "next/link";
import { clsx } from "clsx";
import { DEFAULT_SPECIES_ICON, SPECIES_ICONS } from "@/components/ui/icons";

// Cut types as photo chips. Scrolls sideways on phones so it never wraps into clutter.
export function GroupChips({
  basePath,
  groups,
  activeSlug,
  query,
  icon,
}: {
  basePath: string;
  groups: Array<{ slug: string; name: string; productCount: number; imageUrl: string | null }>;
  activeSlug: string | null;
  query?: Record<string, string | undefined>;
  icon?: string | null;
}) {
  const hrefFor = (group: string | null) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value && key !== "group") params.set(key, value);
    }
    if (group) params.set("group", group);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const total = groups.reduce((sum, group) => sum + group.productCount, 0);
  const Fallback = (icon && SPECIES_ICONS[icon]) || DEFAULT_SPECIES_ICON;
  const items = [
    { slug: null as string | null, name: "All", productCount: total, imageUrl: null as string | null },
    ...groups.map((group) => ({ slug: group.slug as string | null, name: group.name, productCount: group.productCount, imageUrl: group.imageUrl })),
  ];

  return (
    <nav aria-label="Cut types" className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((item) => {
        const active = (item.slug ?? null) === activeSlug;
        return (
          <Link
            key={item.slug ?? "all"}
            href={hrefFor(item.slug)}
            scroll={false}
            aria-current={active ? "true" : undefined}
            className={clsx(
              "flex shrink-0 items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-base font-bold transition active:scale-95",
              active ? "bg-ink text-white shadow-lift" : "bg-white text-ink ring-1 ring-stone-200 hover:ring-brand-300",
            )}
          >
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-stone-200 ring-2 ring-white/80">
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt="" fill sizes="40px" className="object-cover" />
              ) : (
                <span className="grid h-full w-full place-items-center bg-gradient-to-br from-brand-400 to-brand-700 text-white">
                  <Fallback className="h-5 w-5" aria-hidden />
                </span>
              )}
            </span>
            {item.name}
            <span className={clsx("rounded-full px-2 py-0.5 text-xs tabular-nums", active ? "bg-white/20" : "bg-stone-100 text-stone-600")}>
              {item.productCount}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
