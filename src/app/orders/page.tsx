import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ClipboardList, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatPaise } from "@/lib/money";
import { formatDate, formatTime, formatWindow } from "@/lib/time";
import { isOrderStatus, STATUS_META } from "@/lib/order-status";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "My orders",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { placedAt: "desc" },
    take: 30,
    select: {
      id: true,
      number: true,
      status: true,
      totalPaise: true,
      placedAt: true,
      deliveryType: true,
      windowStart: true,
      windowEnd: true,
      estimatedAt: true,
      _count: { select: { items: true } },
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black tracking-tight text-ink sm:text-4xl">My orders</h1>
      <p className="mt-1 text-base text-stone-600">Tap an order to see where it is.</p>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ClipboardList className="h-8 w-8" aria-hidden />}
            title="No orders yet"
            description="When you order fresh meat, it will show up here."
            action={
              <Link href="/shop" className={buttonClasses({ size: "lg" })}>
                Shop fresh meat
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((order) => {
            const status = isOrderStatus(order.status) ? order.status : "PLACED";
            const meta = STATUS_META[status];
            const active = status !== "DELIVERED" && status !== "CANCELLED";
            const when =
              order.deliveryType === "ASAP"
                ? `Express, around ${formatTime(order.estimatedAt)}`
                : formatWindow(order.windowStart, order.windowEnd);

            return (
              <li key={order.id}>
                <Link
                  href={`/orders/${order.id}`}
                  className="group flex items-center gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-stone-200/70 transition hover:ring-brand-300 active:scale-[0.99] sm:p-5"
                >
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${active ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600"}`}
                  >
                    <Truck className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-black tracking-tight text-ink tabular-nums">{order.number}</span>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </span>
                    <span className="mt-1 block text-sm text-stone-600">
                      {formatDate(order.placedAt)} · {order._count.items} {order._count.items === 1 ? "item" : "items"}
                    </span>
                    {active && <span className="mt-0.5 block truncate text-sm font-semibold text-brand-700">{when}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-lg font-black text-ink tabular-nums">{formatPaise(order.totalPaise)}</span>
                    <ChevronRight className="ml-auto mt-1 h-5 w-5 text-stone-400 transition group-hover:text-brand-600" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
