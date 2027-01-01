import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { AddressManager } from "@/components/account/address-manager";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: "Addresses",
  robots: { index: false },
};

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const addresses = await db.address.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 10,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
        <Link href="/account" className="hover:text-ink">Account</Link>
        <ChevronRight className="h-3 w-3" aria-hidden />
        <span className="text-ink">Addresses</span>
      </nav>
      <div className="mt-4">
        <SectionHeading eyebrow="Addresses" title="Delivery addresses" description="Save the places you order to. You can pick one at checkout." />
      </div>
      <div className="mt-8">
        <AddressManager
          addresses={addresses.map((address) => ({
            id: address.id,
            label: address.label === "Work" || address.label === "Other" ? address.label : "Home",
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            landmark: address.landmark ?? undefined,
            locality: address.locality,
            city: address.city,
            pincode: address.pincode,
          }))}
        />
      </div>
    </div>
  );
}
