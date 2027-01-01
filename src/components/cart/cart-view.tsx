"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { clsx } from "clsx";
import { ArrowRight, CircleAlert, CircleCheck, Info, MapPin, ShoppingBasket, Trash } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonBlock } from "@/components/ui/price";
import { ProductImage } from "@/components/shop/product-image";
import { QuantityStepper } from "@/components/shop/quantity-stepper";
import { clearCart, removeFromCart, setCartQuantity, useCartItems } from "@/hooks/use-cart";
import { useIsClient } from "@/hooks/use-mounted";
import { useQuote } from "@/hooks/use-quote";
import type { QuoteLine, QuoteView } from "@/lib/checkout";
import { formatPaise } from "@/lib/money";
import { formatUnitSuffix, isUnit } from "@/lib/units";

export function CartView() {
  const items = useCartItems();
  const isClient = useIsClient();
  const quote = useQuote(isClient ? items : [], null, null);
  const view = quote.view;

  if (!isClient) return <CartSkeleton />;
  if (items.length === 0) return <EmptyCart />;
  if (!view) {
    return quote.status === "error" ? (
      <LoadError message={quote.message} />
    ) : (
      <CartSkeleton />
    );
  }

  const emptyTheCart = () => {
    if (window.confirm("Remove everything from your cart?")) clearCart();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <section aria-label="Items in your cart" className="min-w-0 space-y-3">
        {view.lines.map((line) => (
          <CartLine key={line.productId} line={line} />
        ))}
        <div className="flex items-center justify-between pt-2">
          <Link href="/shop" className="inline-flex h-11 items-center font-bold text-brand-700 hover:text-brand-800">
            + Add more meat
          </Link>
          <button
            type="button"
            onClick={emptyTheCart}
            className="inline-flex h-11 items-center rounded-xl px-3 font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-red-700"
          >
            Empty cart
          </button>
        </div>
      </section>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <DeliveryNotice view={view} />
        <SummaryCard view={view} />
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 border-t border-stone-200 bg-white/95 p-3 shadow-lift backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-stone-500">To pay</p>
            <p className="text-xl font-black text-ink tabular-nums">{formatPaise(view.totalPaise)}</p>
          </div>
          <CheckoutLink view={view} className="flex-1" />
        </div>
      </div>
    </div>
  );
}

function CartLine({ line }: { line: QuoteLine }) {
  const available = line.status === "OK";
  const unit = isUnit(line.unit) ? line.unit : "KG";

  return (
    <article
      className={clsx(
        "flex gap-3 rounded-3xl p-3 shadow-card ring-1 sm:gap-4 sm:p-4",
        available ? "bg-white ring-stone-200/70" : "bg-red-50/60 ring-red-200",
      )}
    >
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl sm:h-28 sm:w-28">
        <ProductImage src={line.imageUrl} alt="" className="absolute inset-0" sizes="112px" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base leading-snug font-bold text-ink">{line.name}</h3>
          <button
            type="button"
            onClick={() => removeFromCart(line.productId)}
            aria-label={`Remove ${line.name} from cart`}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-stone-500 transition hover:bg-red-50 hover:text-red-600 active:scale-90"
          >
            <Trash className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <p className="text-sm text-stone-500 tabular-nums">
          {formatPaise(line.unitPricePaise)} per {formatUnitSuffix(unit)}
        </p>
        {line.message && <p className="mt-1 text-sm leading-snug font-semibold text-red-700">{line.message}</p>}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          {available ? (
            <QuantityStepper
              size="sm"
              value={line.quantity}
              min={line.minQty}
              step={line.stepQty}
              max={line.maxQty}
              unit={unit}
              label={line.name}
              onChange={(next) => setCartQuantity(line.productId, next)}
            />
          ) : (
            <span className="text-sm font-bold text-red-700">Not available now</span>
          )}
          <p className="text-lg font-black text-ink tabular-nums">{formatPaise(line.lineTotalPaise)}</p>
        </div>
      </div>
    </article>
  );
}

function DeliveryNotice({ view }: { view: QuoteView }) {
  if (!view.pincode) {
    return (
      <Notice tone="info" icon={<MapPin className="h-5 w-5" aria-hidden />}>
        Tap your location at the top of the page to check delivery to your area.
      </Notice>
    );
  }
  if (!view.store) return null;
  return (
    <Notice tone="success" icon={<CircleCheck className="h-5 w-5" aria-hidden />}>
      Delivering from {view.store.name}, about {view.store.etaMinutes} minutes.
    </Notice>
  );
}

function SummaryCard({ view }: { view: QuoteView }) {
  const freeDeliveryOn = view.freeDeliveryAbovePaise > 0;
  const progress =
    view.freeDeliveryAbovePaise > 0 ? Math.min(100, Math.round((view.subtotalPaise / view.freeDeliveryAbovePaise) * 100)) : 0;

  return (
    <section aria-labelledby="bill-heading" className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70">
      <h2 id="bill-heading" className="text-lg font-black text-ink">
        Bill summary
      </h2>

      <dl className="mt-4 space-y-3 text-base">
        <SummaryRow label="Items total" value={formatPaise(view.subtotalPaise)} />
        {view.discountPaise > 0 && <SummaryRow label="Discount" value={`− ${formatPaise(view.discountPaise)}`} tone="success" />}
        <SummaryRow label="Delivery" value={deliveryText(view)} tone={view.isFreeDelivery ? "success" : undefined} />
        <div className="flex items-center justify-between gap-4 border-t border-dashed border-stone-200 pt-4">
          <dt className="text-lg font-black text-ink">To pay</dt>
          <dd className="text-2xl font-black text-ink tabular-nums">{formatPaise(view.totalPaise)}</dd>
        </div>
      </dl>

      {freeDeliveryOn && !view.isFreeDelivery && view.freeDeliveryRemainingPaise > 0 && (
        <div className="mt-4 rounded-2xl bg-brand-50 p-3.5">
          <p className="text-sm font-bold text-brand-800">
            Add {formatPaise(view.freeDeliveryRemainingPaise)} more for free delivery
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <div className="h-full rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {view.problems.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm font-semibold text-red-700">
          {view.problems.map((problem) => (
            <li key={problem} className="flex gap-2">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {problem}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-sm text-stone-500">You can pay cash or UPI when your order arrives.</p>

      <div className="mt-5 hidden lg:block">
        <CheckoutLink view={view} />
      </div>
    </section>
  );
}

function CheckoutLink({ view, className }: { view: QuoteView; className?: string }) {
  if (!view.canCheckout) {
    return (
      <span
        aria-disabled="true"
        className={clsx(buttonClasses({ size: "lg", block: true, className: "cursor-not-allowed opacity-60" }), className)}
      >
        Checkout
      </span>
    );
  }
  return (
    <Link href="/checkout" className={clsx(buttonClasses({ size: "lg", block: true }), className)}>
      Checkout <ArrowRight className="h-5 w-5" aria-hidden />
    </Link>
  );
}

function deliveryText(view: QuoteView): string {
  if (!view.deliveryFeeKnown) return "Added at checkout";
  if (view.isFreeDelivery || view.deliveryFeePaise === 0) return "Free";
  return formatPaise(view.deliveryFeePaise);
}

function Notice({
  tone,
  icon,
  children,
}: {
  tone: "info" | "success" | "danger";
  icon: ReactNode;
  children: ReactNode;
}) {
  const styles = {
    info: "bg-sky-50 text-sky-900 ring-sky-200",
    success: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    danger: "bg-red-50 text-red-900 ring-red-200",
  };
  return (
    <div className={clsx("flex items-start gap-3 rounded-2xl p-4 text-base ring-1", styles[tone])}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <p className="leading-relaxed font-semibold">{children}</p>
    </div>
  );
}

function SummaryRow({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-stone-600">{label}</dt>
      <dd className={clsx("font-bold tabular-nums", tone === "success" ? "text-emerald-700" : "text-ink")}>{value}</dd>
    </div>
  );
}

function EmptyCart() {
  return (
    <EmptyState
      icon={<ShoppingBasket className="h-8 w-8" aria-hidden />}
      title="Your basket is empty"
      description="Pick some fresh meat and it will show up here."
      action={
        <Link href="/shop" className={buttonClasses({ size: "lg" })}>
          Browse meat <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      }
    />
  );
}

function CartSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      <SkeletonBlock className="h-32 rounded-3xl" />
      <SkeletonBlock className="h-32 rounded-3xl" />
    </div>
  );
}

function LoadError({ message }: { message: string | null }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-8 text-center shadow-card ring-1 ring-stone-200/70">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600">
        <Info className="h-7 w-7" aria-hidden />
      </span>
      <p className="text-lg font-black text-ink">We could not load your prices</p>
      <p className="text-base text-stone-600">{message ?? "Please check your connection and try again."}</p>
      <button type="button" onClick={() => window.location.reload()} className={buttonClasses({ variant: "outline" })}>
        Try again
      </button>
    </div>
  );
}
