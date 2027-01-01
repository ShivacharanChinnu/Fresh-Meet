import type { Metadata } from "next";
import { CheckoutView, type AddressView } from "@/components/checkout/checkout-view";
import { SectionHeading } from "@/components/ui/section-heading";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Checkout",
};

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const [addresses, settings] = await Promise.all([
    db.address.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 10,
    }),
    getSettings(),
  ]);

  const views: AddressView[] = addresses.map((address) => ({
    id: address.id,
    label: address.label === "Work" || address.label === "Other" ? address.label : "Home",
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    landmark: address.landmark ?? undefined,
    locality: address.locality,
    city: address.city,
    pincode: address.pincode,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 lg:px-8">
      <SectionHeading eyebrow="Checkout" title="Almost there" description="Confirm where, when and how you would like to pay." />
      <div className="mt-8">
        <CheckoutView
          addresses={views}
          upiEnabled={settings.upiId.length > 0}
          defaultName={user.name ?? ""}
          defaultPhone={user.phone ?? undefined}
        />
      </div>
    </div>
  );
}
