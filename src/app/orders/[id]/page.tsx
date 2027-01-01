import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { clsx } from "clsx";
import { ChevronLeft, MapPin, PartyPopper, Receipt, Truck, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { formatPaise } from "@/lib/money";
import { formatDateTime, formatTime, formatWindow } from "@/lib/time";
import { ACTIVE_STATUSES, CUSTOMER_CANCELLABLE, isOrderStatus, STATUS_META, type OrderStatus } from "@/lib/order-status";
import { formatQuantity, isUnit } from "@/lib/units";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { OrderProgress } from "@/components/orders/order-progress";
import { CustomerOrderActions } from "@/components/orders/customer-order-actions";

export const metadata: Metadata = {
  title: "Order",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

const HERO_TONE = {
  info: "bg-sky-50 text-sky-900 ring-sky-200",
  warning: "bg-amber-50 text-amber-900 ring-amber-200",
  brand: "bg-brand-50 text-brand-900 ring-brand-200",
  success: "bg-emerald-50 text-emerald-900 ring-emerald-200",
  neutral: "bg-stone-100 text-stone-900 ring-stone-200",
  danger: "bg-red-50 text-red-900 ring-red-200",
} as const;

type Params = Promise<{ id: string }>;

export default async function OrderDetailPage({ params, searchParams }: { params: Params; searchParams: Promise<SearchParamsInput> }) {
  const { id } = await params;
  const query = await searchParams;
  const user = await requireUser(`/orders/${id}`);

  const order = await db.order.findFirst({
    where: { id, userId: user.id },
    include: {
      items: { orderBy: { nameSnapshot: "asc" } },
      store: { select: { name: true } },
    },
  });
  if (!order) notFound();

  const status: OrderStatus = isOrderStatus(order.status) ? order.status : "PLACED";
  const meta = STATUS_META[status];
  const live = ACTIVE_STATUSES.includes(status);
  const justPlaced = firstParam(query.placed) === "1";
  const slotText =
    order.deliveryType === "ASAP"
      ? `Express, arriving around ${formatTime(order.estimatedAt)}`
      : formatWindow(order.windowStart, order.windowEnd);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-12 sm:px-6 lg:px-8">
      {live && <LiveRefresh intervalMs={20_000} />}

      <Link href="/orders" className="inline-flex h-11 items-center gap-1 rounded-xl pr-3 font-bold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-5 w-5" aria-hidden /> My orders
      </Link>

      {justPlaced && (
        <div role="status" className="mt-4 flex items-start gap-3 rounded-3xl bg-emerald-50 p-5 text-emerald-900 ring-1 ring-emerald-200 animate-fade-up">
          <PartyPopper className="h-7 w-7 shrink-0 text-emerald-600" aria-hidden />
          <div>
            <p className="text-lg font-black">Order placed!</p>
            <p className="text-base">Thank you. We will confirm it shortly. You can follow it here.</p>
          </div>
        </div>
      )}

      <header className="mt-5">
        <p className="text-sm font-bold tracking-wide text-stone-500 uppercase">Your order</p>
        <h1 className="text-3xl font-black tracking-tight text-ink tabular-nums">{order.number}</h1>
        <p className="mt-1 text-base text-stone-600">
          Placed {formatDateTime(order.placedAt)} from {order.store.name}
        </p>
      </header>

      <section aria-label="Current status" className={clsx("mt-6 rounded-3xl p-5 ring-1 sm:p-6", HERO_TONE[meta.tone])}>
        <p className="text-sm font-bold tracking-wide uppercase opacity-80">Status</p>
        <p className="mt-1 text-2xl font-black">{meta.label}</p>
        <p className="mt-1 text-base">{meta.customerText}</p>
        {live && (
          <p className="mt-4 flex items-center gap-2 text-base font-bold">
            <Truck className="h-5 w-5 shrink-0" aria-hidden /> {slotText}
          </p>
        )}
      </section>

      {status !== "CANCELLED" && (
      <section aria-labelledby="progress-heading" className="mt-6 rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
        <h2 id="progress-heading" className="text-lg font-black text-ink">
          Progress
        </h2>
        <div className="mt-5">
          <OrderProgress status={status} />
        </div>
      </section>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="delivery-heading" className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
          <h2 id="delivery-heading" className="text-lg font-black text-ink">
            Delivery
          </h2>
          <dl className="mt-4 space-y-4 text-base">
            <div className="flex gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-stone-500" aria-hidden />
              <div>
                <dt className="sr-only">Address</dt>
                <dd className="leading-relaxed text-stone-800">
                  {order.contactName}, {order.addressLine}, {order.locality}, {order.city} {order.pincode}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Receipt className="mt-0.5 h-5 w-5 shrink-0 text-stone-500" aria-hidden />
              <div>
                <dt className="sr-only">Time</dt>
                <dd className="text-stone-800">{slotText}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-stone-500" aria-hidden />
              <div>
                <dt className="sr-only">Payment</dt>
                <dd className="text-stone-800">
                  {order.paymentMethod === "UPI" ? "UPI" : "Cash"} on delivery ·{" "}
                  <span className="font-semibold">{order.paymentStatus === "PAID" ? "Paid" : "Pay when it arrives"}</span>
                </dd>
              </div>
            </div>
          </dl>
          {order.notes && (
            <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-base text-amber-900">
              <p className="font-bold">Your instructions</p>
              <p className="mt-1 whitespace-pre-line">{order.notes}</p>
            </div>
          )}
        </section>

        <section aria-labelledby="bill-heading" className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
          <h2 id="bill-heading" className="text-lg font-black text-ink">
            Bill
          </h2>
          <dl className="mt-4 space-y-3 text-base">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-stone-600">Items total</dt>
              <dd className="font-bold tabular-nums">{formatPaise(order.subtotalPaise)}</dd>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-600">Coupon {order.couponCode ?? ""}</dt>
                <dd className="font-bold text-emerald-700 tabular-nums">− {formatPaise(order.discountPaise)}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <dt className="text-stone-600">Delivery</dt>
              <dd className="font-bold tabular-nums">{order.deliveryFeePaise === 0 ? "Free" : formatPaise(order.deliveryFeePaise)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-dashed border-stone-200 pt-4">
              <dt className="text-lg font-black text-ink">Total</dt>
              <dd className="text-2xl font-black text-ink tabular-nums">{formatPaise(order.totalPaise)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section aria-labelledby="items-heading" className="mt-6 rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
        <h2 id="items-heading" className="text-lg font-black text-ink">
          Items ({order.items.length})
        </h2>
        <ul className="mt-4 divide-y divide-stone-100">
          {order.items.map((item) => {
            const unit = isUnit(item.unit) ? item.unit : "KG";
            return (
              <li key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="font-bold text-ink">{item.nameSnapshot}</p>
                  <p className="text-sm text-stone-500 tabular-nums">
                    {formatQuantity(item.quantity, unit)} × {formatPaise(item.unitPricePaise)}
                  </p>
                </div>
                <p className="shrink-0 font-black text-ink tabular-nums">{formatPaise(item.lineTotalPaise)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-8">
        <CustomerOrderActions
          orderId={order.id}
          canCancel={CUSTOMER_CANCELLABLE.includes(status)}
          items={order.items.map((item) => ({ productId: item.productId, quantity: item.quantity }))}
        />
      </div>
    </div>
  );
}
