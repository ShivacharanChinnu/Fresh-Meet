import type { Metadata } from "next";
import Link from "next/link";
import { isOrderStatus, STATUS_META, type OrderStatus } from "@/lib/order-status";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { formatPaise } from "@/lib/money";
import { formatTime, formatDateTime, formatWindow } from "@/lib/time";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader, TableShell } from "@/components/admin/admin-ui";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

const FILTERS: Array<{ value: "ALL" | OrderStatus; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PLACED", label: "New" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PREPARING", label: "Preparing" },
  { value: "OUT_FOR_DELIVERY", label: "On the way" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

function deliveryLabel(order: { deliveryType: string; windowStart: Date; windowEnd: Date; estimatedAt: Date }): string {
  return order.deliveryType === "ASAP"
    ? `Express, by ${formatTime(order.estimatedAt)}`
    : formatWindow(order.windowStart, order.windowEnd);
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  await requireAdmin();
  const query = await searchParams;
  const requested = firstParam(query.status) ?? "ALL";
  const filter: "ALL" | OrderStatus = requested !== "ALL" && isOrderStatus(requested) ? requested : "ALL";

  const [orders, counts] = await Promise.all([
    db.order.findMany({
      where: filter === "ALL" ? undefined : { status: filter },
      orderBy: { placedAt: "desc" },
      take: 100,
      select: {
        id: true,
        number: true,
        status: true,
        totalPaise: true,
        placedAt: true,
        contactName: true,
        locality: true,
        paymentMethod: true,
        deliveryType: true,
        windowStart: true,
        windowEnd: true,
        estimatedAt: true,
        _count: { select: { items: true } },
      },
    }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const countByStatus = new Map(counts.map((row) => [row.status, row._count._all]));
  const totalCount = counts.reduce((sum, row) => sum + row._count._all, 0);

  return (
    <>
      <PageHeader title="Orders" description="Newest first. Tap an order to confirm it and move it along." />

      <nav aria-label="Filter orders by status" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((item) => {
          const active = item.value === filter;
          const count = item.value === "ALL" ? totalCount : (countByStatus.get(item.value) ?? 0);
          return (
            <Link
              key={item.value}
              href={item.value === "ALL" ? "/admin/orders" : `/admin/orders?status=${item.value}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition active:scale-95 ${
                active ? "bg-ink text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:ring-stone-300"
              }`}
            >
              {item.label}
              <span className={`rounded-lg px-1.5 py-0.5 text-xs tabular-nums ${active ? "bg-white/20" : "bg-stone-100 text-stone-600"}`}>
                {count}
              </span>
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <EmptyState title="No orders here" description="Orders will show up as customers place them." />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {orders.map((order) => {
              const status = isOrderStatus(order.status) ? order.status : "PLACED";
              const meta = STATUS_META[status];
              return (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="block rounded-2xl border border-stone-200/70 bg-white p-4 shadow-card transition active:scale-[0.99]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-black tracking-tight text-ink tabular-nums">{order.number}</p>
                        <p className="truncate text-sm text-stone-600">
                          {order.contactName} · {order.locality}
                        </p>
                      </div>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div className="text-xs text-stone-500">
                        <p>{deliveryLabel(order)}</p>
                        <p className="mt-0.5">
                          {order._count.items} {order._count.items === 1 ? "item" : "items"} · {order.paymentMethod === "UPI" ? "UPI" : "Cash"}
                        </p>
                      </div>
                      <p className="text-lg font-black text-ink tabular-nums">{formatPaise(order.totalPaise)}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden md:block">
            <TableShell>
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50 text-xs font-bold tracking-wider text-stone-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Delivery</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orders.map((order) => {
                    const status = isOrderStatus(order.status) ? order.status : "PLACED";
                    const meta = STATUS_META[status];
                    return (
                      <tr key={order.id} className="transition hover:bg-brand-50/40">
                        <td className="px-4 py-3">
                          <Link href={`/admin/orders/${order.id}`} className="font-black text-ink tabular-nums hover:text-brand-700">
                            {order.number}
                          </Link>
                          <p className="text-xs text-stone-500">{formatDateTime(order.placedAt)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">{order.contactName}</p>
                          <p className="text-xs text-stone-500">
                            {order.locality} · {order._count.items} {order._count.items === 1 ? "item" : "items"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-stone-700">{deliveryLabel(order)}</td>
                        <td className="px-4 py-3">
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-black text-ink tabular-nums">{formatPaise(order.totalPaise)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableShell>
          </div>
        </>
      )}
    </>
  );
}
