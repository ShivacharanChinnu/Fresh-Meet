"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  BadgeIndianRupee,
  ClipboardCheck,
  ClipboardList,
  House,
  LayoutDashboard,
  Package,
  Settings,
  Shapes,
  Store,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/ui/logo";

const ITEMS: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/prices", label: "Prices", icon: BadgeIndianRupee },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Shapes },
  { href: "/admin/stores", label: "Stores", icon: Store },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/audit", label: "Activity", icon: ClipboardCheck },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Phones get a sticky header with a scrolling row of sections. Laptops get a fixed sidebar.
export function AdminNav({ name }: { name: string }) {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
          <Link href="/admin" className="group flex items-center gap-2.5">
            <LogoMark />
            <span className="text-base font-black text-ink">Admin</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-stone-100 px-3.5 text-sm font-bold text-ink transition active:scale-95"
          >
            <House className="h-4 w-4" aria-hidden /> Shop
          </Link>
        </div>
        <nav aria-label="Admin sections" className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
          {ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-bold transition active:scale-95",
                  active ? "bg-ink text-white" : "bg-stone-100 text-stone-700",
                )}
              >
                <item.icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200 bg-white lg:flex">
        <div className="flex items-center gap-3 px-5 pt-6 pb-5">
          <LogoMark />
          <div className="min-w-0">
            <p className="text-base font-black text-ink">Admin console</p>
            <p className="truncate text-xs text-stone-500">{name}</p>
          </div>
        </div>
        <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto px-3">
          {ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
                  active ? "bg-brand-50 text-brand-800" : "text-stone-700 hover:bg-stone-100",
                )}
              >
                <item.icon className={clsx("h-5 w-5", active ? "text-brand-600" : "text-stone-500")} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-stone-200 p-4">
          <Link href="/" className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100">
            <House className="h-5 w-5 text-stone-500" aria-hidden /> Back to shop
          </Link>
        </div>
      </aside>
    </>
  );
}
