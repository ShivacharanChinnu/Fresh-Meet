import Link from "next/link";
import { Beef, ChevronRight, Search, Sparkles, User } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import type { SpeciesNode } from "@/lib/catalog";
import { initials } from "@/lib/utils";
import { CartLink } from "./cart-link";
import { PincodeChip } from "./pincode-chip";
import { SearchForm } from "./search-form";

type HeaderUser = { name: string | null; phone: string | null; role: string } | null;

// Mobile: logo, search and the delivery-area row. Cart and account are in the bottom tabs.
// Tablet and desktop: one bar with search, cart and account, since there are no bottom tabs.
export function SiteHeader({
  species,
  user,
  pincode,
}: {
  species: SpeciesNode[];
  user: HeaderUser;
  pincode: string | null;
}) {
  const live = species.filter((item) => !item.isComingSoon);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-stone-200/70 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:gap-6 lg:px-8">
        <Logo />

        <nav aria-label="Categories" className="hidden items-center gap-1 lg:flex">
          {live.map((item) => (
            <Link
              key={item.id}
              href={`/shop/${item.slug}`}
              className="rounded-xl px-3.5 py-2 text-sm font-bold text-stone-700 transition hover:bg-brand-50 hover:text-brand-700"
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex flex-1 items-center justify-end gap-2 lg:max-w-xl lg:flex-none lg:gap-3">
          <SearchForm className="hidden flex-1 lg:block" />
          <div className="hidden lg:block">
            <PincodeChip pincode={pincode} />
          </div>
          <Link
            href="/search"
            aria-label="Search"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-ink ring-1 ring-stone-200 shadow-sm transition active:scale-95 lg:hidden"
          >
            <Search className="h-5 w-5" aria-hidden />
          </Link>
          <div className="hidden md:block">
            <CartLink />
          </div>
          <div className="hidden md:block">
            {user ? (
              <Link
                href="/account"
                aria-label="My account"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-black text-white shadow-glow transition active:scale-95"
              >
                {user.name ? initials(user.name) : <User className="h-5 w-5" aria-hidden />}
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-ink px-5 text-sm font-bold text-white shadow-sm transition hover:bg-stone-800"
              >
                Sign in <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </div>
          {user?.role === "ADMIN" && (
            <Link href="/admin" className="hidden h-11 items-center gap-1.5 rounded-2xl bg-ink px-4 text-sm font-bold text-white xl:inline-flex">
              <Sparkles className="h-4 w-4" aria-hidden /> Admin
            </Link>
          )}
        </div>
      </div>

      <div className="px-4 pb-3 lg:hidden">
        <div className="flex items-center gap-2 rounded-2xl bg-stone-50 p-1 ring-1 ring-stone-200/70">
          <PincodeChip pincode={pincode} full className="flex-1" />
          <Link
            href="/shop"
            className="hidden h-11 shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3 text-sm font-bold text-white shadow-glow sm:inline-flex"
          >
            <Beef className="h-4 w-4" aria-hidden /> Shop
          </Link>
        </div>
      </div>
    </header>
  );
}
