import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ClipboardList, LayoutDashboard, MapPin, Phone } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { BRAND } from "@/lib/config";
import { initials } from "@/lib/utils";
import { LogoutButton, ProfileForm } from "@/components/account/profile-form";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const phoneDigits = BRAND.supportPhone.replace(/\s/g, "");

  const rows = [
    { href: "/orders", label: "My orders", hint: "Track, reorder or cancel", icon: ClipboardList },
    { href: "/account/addresses", label: "Saved addresses", hint: "Home, work and more", icon: MapPin },
    ...(user.role === "ADMIN"
      ? [{ href: "/admin", label: "Admin console", hint: "Orders, prices and stores", icon: LayoutDashboard }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
      <header className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-brand-400 to-brand-700 text-2xl font-black text-white shadow-glow">
          {initials(user.name, "T")}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-500">Hello</p>
          <h1 className="truncate text-2xl font-black tracking-tight text-ink">{user.name ?? "Welcome"}</h1>
          <p className="text-base text-stone-600 tabular-nums">{user.phone ?? "Not added yet"}</p>
        </div>
      </header>

      <nav aria-label="Account menu" className="mt-8 space-y-3">
        {rows.map((row) => (
          <Link
            key={row.href}
            href={row.href}
            className="flex min-h-16 items-center gap-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-stone-200/70 transition hover:ring-brand-300 active:scale-[0.99]"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <row.icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold text-ink">{row.label}</span>
              <span className="block text-sm text-stone-500">{row.hint}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-stone-400" aria-hidden />
          </Link>
        ))}
        <a
          href={`tel:${phoneDigits}`}
          className="flex min-h-16 items-center gap-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-stone-200/70 transition hover:ring-brand-300 active:scale-[0.99]"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <Phone className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-ink">Call us</span>
            <span className="block text-sm text-stone-500">{BRAND.supportPhone}</span>
          </span>
          <ChevronRight className="h-5 w-5 text-stone-400" aria-hidden />
        </a>
      </nav>

      <section aria-labelledby="details-heading" className="mt-10">
        <h2 id="details-heading" className="text-lg font-black text-ink">
          Your details
        </h2>
        <Card className="mt-3">
          <ProfileForm initialName={user.name ?? ""} initialEmail={user.email ?? ""} phone={user.phone ?? ""} />
        </Card>
      </section>

      <div className="mt-8 flex justify-center">
        <LogoutButton />
      </div>
    </div>
  );
}
