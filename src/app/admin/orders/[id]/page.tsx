import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MapPin, Phone, Receipt, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { isOrderStatus, STATUS_META, ACTIVE_STATUSES, type OrderStatus } from "@/lib/order-status";
import { formatPaise } from "@/lib/money";
import { formatDateTime, formatWindow } from "@/lib/time";
import { formatQuantity, isUnit } from "@/lib/units";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { OrderProgress } from "@/components/orders/order-progress";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { OrderStatusActions } from "@/components/admin/order-status-actions";
import { PrintButton } from "@/components/admin/print-button";

export const metadata: Metadata = {
  title: "Order",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function AdminOrderDetail({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;

  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: { orderBy: { nameSnapshot: "asc" } },
      events: { orderBy: { createdAt: "asc" } },
      store: { select: { name: true } },
      user: { select: { phone: true, name: true } },
    },
  });
  if (!order) notFound();

  const status: OrderStatus = isOrderStatus(order.status) ? order.status : "PLACED";
  const meta = STATUS_META[status];
  const live = ACTIVE_STATUSES.includes(status);
  const phoneDigits = order.contactPhone.replace(/\s/g, "");

  return (
    <>
      {live && <LiveRefresh intervalMs={15_000} />}
      <div className="no-print">
        <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
          <ChevronLeft className="h-4 w-4" aria-hidden /> All orders
        </Link>
      </div>

      <header className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink tabular-nums sm:text-3xl">{order.number}</h1>
          <p className="mt-1 text-sm text-stone-600">
            Placed {formatDateTime(order.placedAt)} · {order.store.name}
          </p>
        </div>
        <div className="no-print flex items-center gap-2">
          <Badge tone={meta.tone} dot className="px-3 py-1.5 text-sm">{meta.label}</Badge>
          <PrintButton />
        </div>
      </header>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="no-print">
            <OrderProgress status={status} />
          </Card>

          <Card className="no-print">
            <h2 className="mb-4 text-lg font-bold text-ink">Update status</h2>
            <OrderStatusActions orderId={order.id} status={status} />
          </Card>

          <Card className="print-card">
            <h2 className="text-lg font-bold text-ink">Items</h2>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-xs font-bold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="pb-2">Item</th>
                  <th className="pb-2 text-right">Qty</th>
                  <th className="pb-2 text-right">Rate</th>
                  <th className="pb-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {order.items.map((item) => {
                  const unit = isUnit(item.unit) ? item.unit : "KG";
                  return (
                    <tr key={item.id}>
                      <td className="py-3 font-medium text-ink">{item.nameSnapshot}</td>
                      <td className="py-3 text-right tabular-nums">{formatQuantity(item.quantity, unit)}</td>
                      <td className="py-3 text-right tabular-nums">{formatPaise(item.unitPricePaise)}</td>
                      <td className="py-3 text-right font-semibold tabular-nums">{formatPaise(item.lineTotalPaise)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {order.notes && (
              <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-bold">Customer cutting notes</p>
                <p className="mt-1 whitespace-pre-line">{order.notes}</p>
              </div>
            )}
          </Card>

          <Card className="no-print">
            <h2 className="text-lg font-bold text-ink">Timeline</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-stone-200 pl-5">
              {order.events.map((event) => {
                const eventStatus = isOrderStatus(event.status) ? event.status : "PLACED";
                return (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" aria-hidden />
                    <p className="font-semibold text-ink">
                      {STATUS_META[eventStatus].label}
                      <span className="ml-2 text-xs font-medium text-stone-500">by {event.actor.toLowerCase()}</span>
                    </p>
                    <p className="text-xs text-stone-500">{formatDateTime(event.createdAt)}</p>
                    {event.note && <p className="mt-1 text-sm text-stone-700">{event.note}</p>}
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="print-card">
            <h2 className="text-lg font-bold text-ink">Customer</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" aria-hidden />
                <div>
                  <dt className="font-semibold text-ink">{order.contactName}</dt>
                  <dd>
                    <a href={`tel:${phoneDigits}`} className="font-medium text-brand-700 tabular-nums hover:text-brand-800">
                      {order.contactPhone}
                    </a>
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" aria-hidden />
                <div>
                  <dt className="font-semibold text-ink">Deliver to</dt>
                  <dd className="text-stone-600">
                    {order.addressLine}, {order.locality}, {order.city} <span className="font-semibold tabular-nums">{order.pincode}</span>
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" aria-hidden />
                <div>
                  <dt className="font-semibold text-ink">Delivery slot</dt>
                  <dd className="text-stone-600">
                    {order.deliveryType === "ASAP"
                      ? `Express, estimated ${formatDateTime(order.estimatedAt)}`
                      : formatWindow(order.windowStart, order.windowEnd)}
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" aria-hidden />
                <div>
                  <dt className="font-semibold text-ink">{order.paymentMethod === "UPI" ? "UPI on delivery" : "Cash on delivery"}</dt>
                  <dd className="text-stone-600">{order.paymentStatus === "PAID" ? "Collected" : "To collect"}</dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card className="print-card">
            <h2 className="text-lg font-bold text-ink">Bill</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <Row label="Subtotal" value={formatPaise(order.subtotalPaise)} />
              {order.discountPaise > 0 && <Row label={`Coupon ${order.couponCode ?? ""}`} value={`− ${formatPaise(order.discountPaise)}`} />}
              <Row label="Delivery" value={order.deliveryFeePaise === 0 ? "Free" : formatPaise(order.deliveryFeePaise)} />
              <div className="flex items-center justify-between border-t border-dashed border-stone-200 pt-3">
                <dt className="font-bold text-ink">Total</dt>
                <dd className="text-xl font-black tabular-nums">{formatPaise(order.totalPaise)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-stone-500">Customer account: {order.user.name ?? "No name"} · {order.user.phone}</p>
          </Card>
        </aside>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-stone-600">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
