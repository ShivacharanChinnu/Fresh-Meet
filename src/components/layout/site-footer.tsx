import Link from "next/link";
import { Mail, Phone, Leaf } from "lucide-react";
import { BRAND } from "@/lib/config";
import type { SpeciesNode } from "@/lib/catalog";
import { Logo } from "@/components/ui/logo";

export function SiteFooter({ species }: { species: SpeciesNode[] }) {
  const live = species.filter((item) => !item.isComingSoon);
  const year = new Date().getFullYear();

  return (
    <footer className="no-print mt-20 bg-ink text-stone-300 md:mt-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <Logo variant="light" />
          <p className="mt-4 max-w-sm text-base leading-7 text-stone-400">{BRAND.description}</p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">
            <Leaf className="h-4 w-4 text-emerald-300" aria-hidden /> Cut fresh. Weighed honestly. Delivered warm.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-black tracking-wider text-white uppercase">Shop</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-base md:grid-cols-1">
            {live.map((item) => (
              <li key={item.id}>
                <Link href={`/shop/${item.slug}`} className="transition hover:text-white">
                  {item.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/orders" className="transition hover:text-white">
                Track my order
              </Link>
            </li>
            <li>
              <Link href="/credits" className="transition hover:text-white">
                Photo credits
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-black tracking-wider text-white uppercase">Need help?</h2>
          <div className="mt-4 space-y-3">
            <a
              href={`tel:${BRAND.supportPhone.replace(/\s/g, "")}`}
              className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 text-base font-bold text-white transition hover:bg-white/15"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-white">
                <Phone className="h-5 w-5" aria-hidden />
              </span>
              <span>
                Call us
                <span className="block text-sm font-medium text-stone-300">{BRAND.supportPhone}</span>
              </span>
            </a>
            <a href={`mailto:${BRAND.supportEmail}`} className="flex items-center gap-3 text-sm transition hover:text-white">
              <Mail className="h-4 w-4" aria-hidden /> {BRAND.supportEmail}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {year} {BRAND.name}. All rights reserved.</p>
          <p>Prices include all taxes. Final weight is shown on your bill.</p>
        </div>
      </div>
    </footer>
  );
}
