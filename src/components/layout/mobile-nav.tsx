"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Beef, ClipboardList, House, User, ShoppingBag } from "lucide-react";
import { clsx } from "clsx";
import { useCartItems } from "@/hooks/use-cart";
import { useIsClient } from "@/hooks/use-mounted";

// Five big tabs with an icon and a short word. Everything important is reachable with one thumb.
export function MobileNav({ isSignedIn }: { isSignedIn: boolean }) {
  const pathname = usePathname();
  const items = useCartItems();
  const isClient = useIsClient();
  const cartCount = isClient ? items.length : 0;

  const tabs = [
    { href: "/", label: "Home", icon: House, active: (p: string) => p === "/" },
    { href: "/shop", label: "Meat", icon: Beef, active: (p: string) => p.startsWith("/shop") || p.startsWith("/product") || p.startsWith("/search") },
    { href: "/cart", label: "Cart", icon: ShoppingBag, active: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout"), badge: cartCount },
    { href: "/orders", label: "Orders", icon: ClipboardList, active: (p: string) => p.startsWith("/orders") },
    {
      href: isSignedIn ? "/account" : "/login",
      label: isSignedIn ? "Profile" : "Sign in",
      icon: User,
      active: (p: string) => p.startsWith("/account") || p.startsWith("/login"),
    },
  ];

  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const active = tab.active(pathname);
          const Icon = tab.icon;
          return (
            <li key={tab.label}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className="flex flex-col items-center gap-0.5 py-2 text-xs font-bold transition active:scale-95"
              >
                <span
                  className={clsx(
                    "relative grid h-9 w-14 place-items-center rounded-full transition",
                    active ? "bg-brand-100 text-brand-700" : "text-stone-500",
                  )}
                >
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.5 : 2} aria-hidden />
                  {tab.badge ? (
                    <span className="absolute -top-0.5 right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-black text-white ring-2 ring-white tabular-nums">
                      {tab.badge}
                    </span>
                  ) : null}
                </span>
                <span className={clsx(active ? "text-brand-700" : "text-stone-600")}>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
