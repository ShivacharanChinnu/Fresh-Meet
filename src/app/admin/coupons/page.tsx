import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPaise } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import { PageHeader, TableShell } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Ticket } from "lucide-react";
import { CouponToggle } from "@/components/admin/coupon-toggle";

export const metadata: Metadata = {
  title: "Coupons",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  await requireAdmin();
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Coupons"
        description="Offer percentage or flat discounts. Usage is counted at checkout and restored if an order is cancelled."
        actions={
          <Link href="/admin/coupons/new" className={buttonClasses({})}>
            <Plus className="h-4 w-4" aria-hidden /> New coupon
          </Link>
        }
      />

      {coupons.length === 0 ? (
        <EmptyState icon={<Ticket className="h-7 w-7" aria-hidden />} title="No coupons yet" description="Create a welcome offer or a festival discount." />
      ) : (
        <TableShell>
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-stone-50 text-left text-xs font-bold tracking-wider text-stone-500 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Min order</th>
                <th className="px-4 py-3">Used</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"><span className="sr-only">Toggle</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {coupons.map((coupon) => {
                const expired = coupon.expiresAt !== null && coupon.expiresAt < now;
                const exhausted = coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit;
                return (
                  <tr key={coupon.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold tracking-wide text-ink">{coupon.code}</p>
                      <p className="text-xs text-stone-500">{coupon.title}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink tabular-nums">
                      {coupon.kind === "PERCENT"
                        ? `${coupon.value}% off${coupon.maxDiscountPaise ? ` (max ${formatPaise(coupon.maxDiscountPaise)})` : ""}`
                        : `${formatPaise(coupon.value)} off`}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-600">{coupon.minOrderPaise > 0 ? formatPaise(coupon.minOrderPaise) : "None"}</td>
                    <td className="px-4 py-3 tabular-nums text-stone-600">
                      {coupon.usedCount}
                      {coupon.usageLimit !== null ? ` / ${coupon.usageLimit}` : ""}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{coupon.expiresAt ? formatDateTime(coupon.expiresAt) : "No expiry"}</td>
                    <td className="px-4 py-3">
                      {!coupon.isActive ? (
                        <Badge tone="neutral">Off</Badge>
                      ) : expired ? (
                        <Badge tone="danger">Expired</Badge>
                      ) : exhausted ? (
                        <Badge tone="warning">Used up</Badge>
                      ) : (
                        <Badge tone="success" dot>Live</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <CouponToggle id={coupon.id} active={coupon.isActive} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
