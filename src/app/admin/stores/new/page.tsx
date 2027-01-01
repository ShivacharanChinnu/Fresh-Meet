import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/admin-ui";
import { StoreForm, type StoreFormValues } from "@/components/admin/store-form";

export const metadata: Metadata = {
  title: "Add store",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function NewStorePage() {
  await requireAdmin();
  const initial: StoreFormValues = {
    name: "",
    phone: "",
    addressLine: "",
    locality: "",
    city: "",
    pincode: "",
    opensAt: "08:00",
    closesAt: "21:00",
    prepMinutes: "20",
    travelMinutes: "25",
    slotMinutes: "30",
    slotCapacity: "10",
    minOrderRupees: "300",
    deliveryFeeRupees: "30",
    freeDeliveryAboveRupees: "600",
    isActive: true,
    isAcceptingOrders: true,
  };

  return (
    <>
      <Link href="/admin/stores" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All stores
      </Link>
      <PageHeader title="Add store" description="You can set delivery pincodes and stock after saving." />
      <StoreForm initial={initial} />
    </>
  );
}
