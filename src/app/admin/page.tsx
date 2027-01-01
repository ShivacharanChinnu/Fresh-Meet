import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BadgeIndianRupee, ClipboardList, IndianRupee, Package, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { ACTIVE_STATUSES, STATUS_META, isOrderStatus } from "@/lib/order-status";
import { formatPaise } from "@/lib/money";
import { businessDayStart, formatDateTime, formatTime } from "@/lib/time";
import { formatQuantity, isUnit } from "@/lib/units";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiCard, PageHeader } from "@/components/admin/admin-ui";
import { StoreAcceptingToggle } from "@/components/admin/store-accepting-toggle";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();
  const now = new Date();
  const todayStart = new Date(businessDayStart(now.getTime()));
  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [todayOrders, revenue, activeCount, placedCount, recentOrders, stores, lowStockRows, topGroups] = await Promise.all([
    db.order.count({ where: { placedAt: { gte: todayStart } } }),
    db.order.aggregate({
      where: { placedAt: { gte: todayStart }, status: { not: "CANCELLED" } },
      _sum: { totalPaise: true },
    }),
    db.order.count({ where: { status: { in: [...ACTIVE_STATUSES] } } }),
    db.order.count({ where: { status: "PLACED" } }),
    db.order.findMany({
      orderBy: { placedAt: "desc" },
      take: 8,
      select: { id: true, number: true, status: true, totalPaise: true, placedAt: true, contactName: true, deliveryType: true, windowStart: true },
    }),
    db.store.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, opensAt: true, closesAt: true, isActive: true, isAcceptingOrders: true },
    }),
    db.storeProduct.findMany({
      where: { stockQty: { not: null } },
      take: 60,
      select: {
        stockQty: true,
        product: { select: { name: true, unit: true, stepQty: true } },
        store: { select: { name: true } },
      },
    }),
    db.orderItem.groupBy({
      by: ["productId"],
      where: { order: { placedAt: { gte: weekStart }, status: { not: "CANCELLED" } } },
      _sum: { lineTotalPaise: true, quantity: true },
      orderBy: { _sum: { lineTotalPaise: "desc" } },
      take: 5,
    }),
  ]);

  const topProducts = topGroups.length
    ? await db.product.findMany({
        where: { id: { in: topGroups.map((group) => group.productId) } },
        select: { id: true, name: true, unit: true },
      })
    : [];
  const productNames = new Map(topProducts.map((product) => [product.id, product]));

  const lowStock = lowStockRows
    .filter((row) => {
      const unit = isUnit(row.product.unit) ? row.product.unit : "KG";
      const threshold = unit === "KG" || unit === "LITRE" ? row.product.stepQty * 4 : 3;
      return row.stockQty !== null && row.stockQty <= threshold;
    })
    .slice(0, 6);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Today's figures reset at midnight (IST)."
        actions={
          <>
            <Link href="/admin/prices" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white">
              <BadgeIndianRupee className="h-4 w-4" aria-hidden /> Update prices
            </Link>
            <Link href="/admin/orders?status=PLACED" className="inline-flex h-10 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-ink">
              <ClipboardList className="h-4 w-4" aria-hidden /> New orders ({placedCount})
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Orders today" value={String(todayOrders)} hint="Placed since midnight" icon={<ClipboardList className="h-4.5 w-4.5" aria-hidden />} />
        <KpiCard
          label="Revenue today"
          value={formatPaise(revenue._sum.totalPaise ?? 0)}
          hint="Excludes cancelled orders"
          tone="emerald"
          icon={<IndianRupee className="h-4.5 w-4.5" aria-hidden />}
        />
        <KpiCard label="In progress" value={String(activeCount)} hint={`${placedCount} waiting to be confirmed`} tone="amber" icon={<Truck className="h-4.5 w-4.5" aria-hidden />} />
        <KpiCard label="Low stock" value={String(lowStock.length)} hint="Items running out today" tone="sky" icon={<AlertTriangle className="h-4.5 w-4.5" aria-hidden />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h2 className="font-bold text-ink">Latest orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-brand-700 hover:text-brand-800">View all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No orders yet" description="Orders will appear here as customers check out." />
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentOrders.map((order) => {
                const status = isOrderStatus(order.status) ? order.status : "PLACED";
                return (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-stone-50">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink tabular-nums">{order.number}</p>
                        <p className="truncate text-xs text-stone-500">
                          {order.contactName} · {order.deliveryType === "ASAP" ? "Express" : `Window ${formatTime(order.windowStart)}`} · {formatDateTime(order.placedAt)}
                        </p>
                      </div>
                      <p className="font-semibold text-ink tabular-nums">{formatPaise(order.totalPaise)}</p>
                      <Badge tone={STATUS_META[status].tone}>{STATUS_META[status].label}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="font-bold text-ink">Stores</h2>
            <ul className="mt-4 space-y-3">
              {stores.map((store) => (
                <li key={store.id} className="rounded-xl bg-stone-50 p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{store.name}</p>
                      <p className="text-xs text-stone-500">Hours {store.opensAt} – {store.closesAt}</p>
                    </div>
                    {store.isActive ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral">Inactive</Badge>}
                  </div>
                  <div className="mt-3">
                    <StoreAcceptingToggle storeId={store.id} checked={store.isAcceptingOrders} />
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/admin/stores" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800">
              Manage stores and delivery areas
            </Link>
          </Card>

          <Card>
            <h2 className="font-bold text-ink">Top sellers (7 days)</h2>
            {topGroups.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">No sales in the last 7 days yet.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {topGroups.map((group, index) => {
                  const product = productNames.get(group.productId);
                  return (
                    <li key={group.productId} className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-bold text-stone-600">{index + 1}</span>
                        <span className="truncate font-medium text-ink">{product?.name ?? "Removed item"}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{formatPaise(group._sum.lineTotalPaise ?? 0)}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 font-bold text-ink">
              <Package className="h-4.5 w-4.5 text-stone-500" aria-hidden /> Low stock
            </h2>
            {lowStock.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">Stock levels look healthy.</p>
            ) : (
              <ul className="mt-4 space-y-2.5 text-sm">
                {lowStock.map((row, index) => {
                  const unit = isUnit(row.product.unit) ? row.product.unit : "KG";
                  return (
                    <li key={`${row.store.name}-${index}`} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">
                        <span className="font-medium text-ink">{row.product.name}</span>
                        <span className="text-xs text-stone-500"> · {row.store.name}</span>
                      </span>
                      <Badge tone="warning">{formatQuantity(row.stockQty ?? 0, unit)} left</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/admin/stores" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800">
              Update stock
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}
