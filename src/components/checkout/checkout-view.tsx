"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { Banknote, Briefcase, Check, CircleAlert, House, MapPin, Plus, Smartphone, Tag, Truck } from "lucide-react";
import { submitOrder } from "@/actions/checkout";
import { AddressForm } from "@/components/checkout/address-form";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SkeletonBlock } from "@/components/ui/price";
import { useToast } from "@/components/ui/toast";
import { clearCart, useCartItems } from "@/hooks/use-cart";
import { useIsClient } from "@/hooks/use-mounted";
import { useQuote } from "@/hooks/use-quote";
import type { DeliveryView, QuoteView } from "@/lib/checkout";
import { formatPaise } from "@/lib/money";
import { formatTime } from "@/lib/time";

export type AddressView = {
  id: string;
  label: "Home" | "Work" | "Other";
  fullName: string;
  phone: string;
  line1: string;
  landmark?: string;
  locality: string;
  city: string;
  pincode: string;
};

type SlotView = DeliveryView["slots"][number];
type DeliveryChoice = "ASAP" | "SCHEDULED";
type PaymentChoice = "COD" | "UPI";

export function CheckoutView({
  addresses,
  upiEnabled,
  defaultName,
  defaultPhone,
}: {
  addresses: AddressView[];
  upiEnabled: boolean;
  defaultName: string;
  defaultPhone?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const items = useCartItems();
  const isClient = useIsClient();

  const [addressId, setAddressId] = useState<string | null>(addresses[0]?.id ?? null);
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const [deliveryChoice, setDeliveryChoice] = useState<DeliveryChoice>("ASAP");
  const [slotChoice, setSlotChoice] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentChoice>("COD");
  const [notes, setNotes] = useState("");
  const [couponDraft, setCouponDraft] = useState("");
  const [coupon, setCoupon] = useState<string | null>(null);
  // One key per checkout screen, so a double tap or a retry can never create two orders.
  const [idempotencyKey] = useState(createIdempotencyKey);
  const [placing, startPlacing] = useTransition();

  const quote = useQuote(isClient ? items : [], addressId, coupon);
  const view = quote.view;
  const delivery = view?.delivery ?? null;
  const asap = delivery?.asap ?? null;
  const slots = delivery?.slots ?? [];

  // Derived rather than stored, so the choice always matches what the server says is still open.
  const mode: DeliveryChoice = deliveryChoice === "ASAP" && asap && !asap.available ? "SCHEDULED" : deliveryChoice;
  const openSlots = slots.filter((slot) => !slot.full);
  const activeSlot =
    slotChoice && openSlots.some((slot) => slot.windowStart === slotChoice) ? slotChoice : (openSlots[0]?.windowStart ?? null);
  const reason = blockedReason(view, addressId, addingAddress, mode, activeSlot);

  const placeOrder = () => {
    if (reason !== null || !addressId) return;
    startPlacing(async () => {
      const result = await submitOrder({
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        addressId,
        deliveryType: mode,
        windowStart: mode === "SCHEDULED" ? (activeSlot ?? undefined) : undefined,
        paymentMethod,
        notes: notes.trim() || undefined,
        couponCode: coupon ?? undefined,
        idempotencyKey,
      });
      if (!result.ok) {
        toast.show(result.error, "error");
        return;
      }
      clearCart();
      router.push(`/orders/${result.data.orderId}?placed=1`);
    });
  };

  const applyCoupon = () => setCoupon(couponDraft.trim().toUpperCase() || null);
  const removeCoupon = () => {
    setCoupon(null);
    setCouponDraft("");
  };

  if (isClient && items.length === 0) {
    return (
      <EmptyState
        title="Nothing to check out"
        description="Your basket is empty. Add some fresh meat first."
        action={
          <Link href="/shop" className={buttonClasses({ size: "lg" })}>
            Browse meat
          </Link>
        }
      />
    );
  }

  const slotsByDay = new Map<string, SlotView[]>();
  for (const slot of slots) {
    const list = slotsByDay.get(slot.dayLabel) ?? [];
    list.push(slot);
    slotsByDay.set(slot.dayLabel, list);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="min-w-0 space-y-10">
        <Step number={1} title="Where should we deliver?">
          {addresses.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.map((address) => {
                const active = address.id === addressId && !addingAddress;
                const Icon = address.label === "Work" ? Briefcase : address.label === "Other" ? MapPin : House;
                return (
                  <button
                    key={address.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setAddressId(address.id);
                      setAddingAddress(false);
                    }}
                    className={clsx(
                      "flex w-full gap-3 rounded-3xl bg-white p-4 text-left ring-1 transition active:scale-[0.99]",
                      active ? "shadow-glow ring-2 ring-brand-500" : "ring-stone-200 hover:ring-stone-300",
                    )}
                  >
                    <span
                      className={clsx(
                        "grid h-11 w-11 shrink-0 place-items-center rounded-2xl",
                        active ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600",
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-black text-ink">{address.label}</span>
                        {active && <Check className="h-5 w-5 text-brand-600" aria-hidden />}
                      </span>
                      <span className="mt-1 block text-base leading-snug text-stone-700">
                        {address.line1}, {address.locality}, {address.city} {address.pincode}
                      </span>
                      <span className="mt-1 block text-sm text-stone-500">
                        {address.fullName} · {address.phone}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {addingAddress ? (
            <div className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
              <h3 className="mb-5 text-lg font-black text-ink">New delivery address</h3>
              <AddressForm
                formId="checkout-address"
                defaultName={defaultName}
                defaultPhone={defaultPhone}
                submitLabel="Save and deliver here"
                onSaved={(id) => {
                  setAddressId(id);
                  setAddingAddress(false);
                }}
                onCancel={addresses.length > 0 ? () => setAddingAddress(false) : undefined}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingAddress(true)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 text-base font-black text-brand-800 transition hover:bg-brand-50 active:scale-[0.99]"
            >
              <Plus className="h-5 w-5" aria-hidden /> Add a new address
            </button>
          )}
        </Step>

        <Step number={2} title="When should it arrive?">
          {!view ? (
            <SkeletonBlock className="h-40 rounded-3xl" />
          ) : (
            <div className="space-y-5">
              <button
                type="button"
                disabled={!asap?.available}
                aria-pressed={mode === "ASAP"}
                onClick={() => setDeliveryChoice("ASAP")}
                className={clsx(
                  "flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 sm:p-5",
                  mode === "ASAP" ? "shadow-glow ring-2 ring-brand-500" : "ring-stone-200 hover:ring-stone-300",
                )}
              >
                <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", mode === "ASAP" ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700")}>
                  <Truck className="h-6 w-6" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-black text-ink">Deliver as soon as possible</span>
                  <span className="mt-0.5 block text-base text-stone-600">{expressText(asap)}</span>
                </span>
                {mode === "ASAP" && <Check className="h-6 w-6 shrink-0 text-brand-600" aria-hidden />}
              </button>

              {slots.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-base font-bold text-stone-700">Or pick a time window</p>
                  {[...slotsByDay].map(([day, daySlots]) => (
                    <div key={day} className="space-y-2.5">
                      <p className="text-sm font-black tracking-wider text-stone-500 uppercase">{day}</p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {daySlots.map((slot) => {
                          const selected = mode === "SCHEDULED" && activeSlot === slot.windowStart;
                          return (
                            <button
                              key={slot.windowStart}
                              type="button"
                              disabled={slot.full}
                              aria-pressed={selected}
                              onClick={() => {
                                setDeliveryChoice("SCHEDULED");
                                setSlotChoice(slot.windowStart);
                              }}
                              className={clsx(
                                "flex min-h-16 flex-col items-center justify-center rounded-2xl px-2 py-2.5 text-center ring-1 transition active:scale-95 disabled:cursor-not-allowed",
                                selected
                                  ? "bg-brand-600 text-white shadow-glow ring-brand-600"
                                  : slot.full
                                    ? "bg-stone-100 text-stone-400 ring-stone-200 line-through"
                                    : "bg-white text-ink ring-stone-200 hover:ring-brand-300",
                              )}
                            >
                              <span className="text-base font-bold tabular-nums">{slot.label}</span>
                              <span className={clsx("mt-0.5 text-xs font-semibold", selected ? "text-white/85" : "text-stone-500")}>
                                {slot.full ? "Fully booked" : `${slot.remaining} left`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                !asap?.available && (
                  <Notice tone="warning">No delivery times are open right now. Please check back a little later.</Notice>
                )
              )}
            </div>
          )}
        </Step>

        <Step number={3} title="How will you pay?">
          <div className="grid gap-3 sm:grid-cols-2">
            <PaymentCard
              active={paymentMethod === "COD"}
              icon={<Banknote className="h-6 w-6" aria-hidden />}
              title="Cash on delivery"
              text="Pay the rider in cash when it arrives"
              onSelect={() => setPaymentMethod("COD")}
            />
            {upiEnabled && (
              <PaymentCard
                active={paymentMethod === "UPI"}
                icon={<Smartphone className="h-6 w-6" aria-hidden />}
                title="UPI on delivery"
                text="Pay with any UPI app at the door"
                onSelect={() => setPaymentMethod("UPI")}
              />
            )}
          </div>
        </Step>

        <Step number={4} title="Anything else?" hint="Optional">
          <div className="space-y-6 rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
            <Field label="Cutting or packing instructions" htmlFor="checkout-notes" hint="For example: cut into small pieces, no skin, keep the liver separate.">
              <Textarea
                id="checkout-notes"
                value={notes}
                maxLength={300}
                rows={3}
                placeholder="Write anything the butcher should know"
                onChange={(event) => setNotes(event.target.value)}
              />
            </Field>

            <div className="space-y-2.5">
              <label htmlFor="checkout-coupon" className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                <Tag className="h-4 w-4 text-brand-600" aria-hidden /> Have a coupon code?
              </label>
              {coupon ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200">
                  <span className="font-black tracking-wide text-ink">{coupon}</span>
                  <button type="button" onClick={removeCoupon} className="h-10 rounded-xl px-3 text-sm font-bold text-red-700 hover:bg-red-50">
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    id="checkout-coupon"
                    value={couponDraft}
                    placeholder="e.g. WELCOME10"
                    autoCapitalize="characters"
                    autoComplete="off"
                    onChange={(event) => setCouponDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        applyCoupon();
                      }
                    }}
                  />
                  <Button variant="dark" onClick={applyCoupon} disabled={!couponDraft.trim()} className="shrink-0">
                    Apply
                  </Button>
                </div>
              )}
              {coupon && view?.coupon && (
                <p className={clsx("text-sm font-semibold", view.coupon.applied ? "text-emerald-700" : "text-red-700")} role="status">
                  {view.coupon.message}
                </p>
              )}
            </div>
          </div>
        </Step>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        {view && <CheckoutNotices view={view} />}
        <BillCard view={view} itemCount={items.length} />
        <div className="hidden lg:block">
          <PlaceButton view={view} reason={reason} pending={placing} onPlace={placeOrder} />
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 border-t border-stone-200 bg-white/95 p-3 shadow-lift backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-stone-500">{reason ?? "To pay"}</p>
            <p className="text-xl font-black text-ink tabular-nums">{view ? formatPaise(view.totalPaise) : "—"}</p>
          </div>
          <PlaceButton view={view} reason={reason} pending={placing} onPlace={placeOrder} className="flex-1" compact />
        </div>
      </div>
    </div>
  );
}

function Step({ number, title, hint, children }: { number: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`step-${number}`} className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-ink text-lg font-black text-white">{number}</span>
        <div>
          <h2 id={`step-${number}`} className="text-xl font-black tracking-tight text-ink sm:text-2xl">
            {title}
          </h2>
          {hint && <p className="text-sm text-stone-500">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function PaymentCard({
  active,
  icon,
  title,
  text,
  onSelect,
}: {
  active: boolean;
  icon: ReactNode;
  title: string;
  text: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={clsx(
        "flex items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 transition active:scale-[0.99] sm:p-5",
        active ? "shadow-glow ring-2 ring-brand-500" : "ring-stone-200 hover:ring-stone-300",
      )}
    >
      <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", active ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-700")}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-black text-ink">{title}</span>
        <span className="mt-0.5 block text-sm text-stone-600">{text}</span>
      </span>
      {active && <Check className="h-6 w-6 shrink-0 text-brand-600" aria-hidden />}
    </button>
  );
}

function CheckoutNotices({ view }: { view: QuoteView }) {
  if (view.problems.length === 0) return null;
  return (
    <Notice tone="danger">
      <span className="font-bold">Please check your order:</span>
      <ul className="mt-1 list-inside list-disc">
        {view.problems.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
    </Notice>
  );
}

function BillCard({ view, itemCount }: { view: QuoteView | null; itemCount: number }) {
  return (
    <section aria-labelledby="checkout-bill" className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70">
      <h2 id="checkout-bill" className="text-lg font-black text-ink">
        Your bill
      </h2>
      {!view ? (
        <div className="mt-4 space-y-3" aria-hidden>
          <SkeletonBlock className="h-5 w-full" />
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-8 w-1/2" />
        </div>
      ) : (
        <dl className="mt-4 space-y-3 text-base">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-stone-600">Items ({itemCount})</dt>
            <dd className="font-bold tabular-nums">{formatPaise(view.subtotalPaise)}</dd>
          </div>
          {view.discountPaise > 0 && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-stone-600">Coupon</dt>
              <dd className="font-bold text-emerald-700 tabular-nums">− {formatPaise(view.discountPaise)}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <dt className="text-stone-600">Delivery</dt>
            <dd className={clsx("font-bold tabular-nums", view.isFreeDelivery && "text-emerald-700")}>
              {!view.deliveryFeeKnown ? "—" : view.isFreeDelivery || view.deliveryFeePaise === 0 ? "Free" : formatPaise(view.deliveryFeePaise)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-dashed border-stone-200 pt-4">
            <dt className="text-lg font-black text-ink">To pay</dt>
            <dd className="text-2xl font-black text-ink tabular-nums">{formatPaise(view.totalPaise)}</dd>
          </div>
        </dl>
      )}
      <p className="mt-4 flex items-start gap-2 text-sm text-stone-500">
        <Banknote className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Pay when your order arrives. Nothing is charged now.
      </p>
    </section>
  );
}

function PlaceButton({
  view,
  reason,
  pending,
  onPlace,
  className,
  compact = false,
}: {
  view: QuoteView | null;
  reason: string | null;
  pending: boolean;
  onPlace: () => void;
  className?: string;
  compact?: boolean;
}) {
  const disabled = reason !== null || pending;
  return (
    <div className={clsx("w-full", className)}>
      <Button
        size="lg"
        block
        pending={pending}
        disabled={disabled}
        onClick={onPlace}
        icon={<Check className="h-5 w-5" aria-hidden />}
        className={compact ? "h-14" : undefined}
      >
        {compact ? "Place order" : view ? `Place order · ${formatPaise(view.totalPaise)}` : "Place order"}
      </Button>
      {!compact && reason && (
        <p className="mt-2 flex items-start justify-center gap-1.5 text-center text-sm font-semibold text-stone-600">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {reason}
        </p>
      )}
    </div>
  );
}

function Notice({ tone, children }: { tone: "warning" | "danger"; children: ReactNode }) {
  return (
    <div
      role="status"
      className={clsx(
        "rounded-2xl p-4 text-base font-semibold ring-1",
        tone === "warning" ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-red-50 text-red-900 ring-red-200",
      )}
    >
      {children}
    </div>
  );
}

function expressText(asap: DeliveryView["asap"] | null): string {
  if (!asap) return "Checking delivery time…";
  if (asap.closed) return "The shop is closed right now";
  if (asap.full) return "Fully booked for this time. Pick a time window below.";
  if (!asap.available) return "Not available right now";
  return `About ${asap.etaMinutes} minutes, around ${formatTime(new Date(asap.estimatedAt))}`;
}

function blockedReason(
  view: QuoteView | null,
  addressId: string | null,
  addingAddress: boolean,
  mode: DeliveryChoice,
  activeSlot: string | null,
): string | null {
  if (!view) return "Checking your prices…";
  if (addingAddress || !addressId) return "Save your address to continue";
  if (!view.store) return "We do not deliver to this address yet";
  if (!view.orderingEnabled) return "We are not taking orders right now";
  if (view.belowMinOrder) return `Add ${formatPaise(view.minOrderShortfallPaise)} more to order`;
  if (view.problems.length > 0 || !view.canCheckout) return "Fix the items in your cart first";
  if (mode === "SCHEDULED" && !activeSlot) return "Choose a delivery time";
  return null;
}

function createIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
