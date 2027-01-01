import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/admin-ui";
import { CouponForm } from "@/components/admin/coupon-form";

export const metadata: Metadata = {
  title: "New coupon",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function NewCouponPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/coupons" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All coupons
      </Link>
      <PageHeader title="New coupon" description="Codes are case-insensitive for customers." />
      <CouponForm />
    </>
  );
}
